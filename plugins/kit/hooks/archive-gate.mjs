// PreToolUse(Bash|PowerShell) hook: blocks archiving a change until /kit:verify passed (quality-gates design D4;
// spec: quality-gates "Archive gate", "Archive gate covers moving the folder"). An archive is `openspec archive <change>`,
// the archive skill's first step `openspec instructions archive --change <change>` (before it syncs any main spec), or
// a move of openspec/changes/<change> into openspec/changes/archive/ (openspec-2-migration D11).
// On an allowed archive it adds a reminder about open decisions (build-readiness D6).
// Inert outside kit projects (no .claude/kit.json). Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyStatus } from '../scripts/verify.mjs';
import { knowledgeRel } from '../scripts/knowledge.mjs';
import { decisionStatus, openLine } from '../scripts/decisions.mjs';
import { isKitProject, projectDir as hookDir } from './kit-project.mjs';

const MOVERS = ['mv', 'move', 'move-item', 'mi'];
const CDS = ['cd', 'set-location', 'sl', 'pushd'];
const SHELLS = ['Bash', 'PowerShell'];
const NAME = /^[a-z0-9][a-z0-9-]*$/;

/** Shell words of one command segment, quotes removed (enough for paths; not a full shell parser). */
const words = s => [...s.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(m => m[1] ?? m[2] ?? m[3]);
const slash = p => p.replace(/\\/g, '/').replace(/\/+$/, '');
const join = (base, p) => (!base || /^([a-z]:)?\//i.test(p) ? p : `${base}/${p}`);

/** Changes a move segment archives: a source openspec/changes/<name> and a destination under changes/archive/, each with
 *  the folder its path puts the project in ('' when the path starts at openspec/). */
function moved(ws, base) {
  const paths = [];
  let dest = null;
  for (let i = 1; i < ws.length; i++) {
    const w = ws[i];
    if (/^(-t|--target-directory|-destination)$/i.test(w)) { dest = slash(join(base, ws[++i] ?? '')); continue; }
    if (/^--target-directory=/.test(w)) { dest = slash(join(base, w.split('=')[1])); continue; }
    if (/^-(path|literalpath)$/i.test(w)) { paths.push(slash(join(base, ws[++i] ?? ''))); continue; }
    if (w.startsWith('-')) continue;
    paths.push(slash(join(base, w)));
  }
  const inArchive = p => /(^|\/)openspec\/changes\/archive(\/|$)/.test(p);
  if (!dest) { const d = paths.filter(inArchive).pop(); if (!d) return []; dest = d; paths.splice(paths.lastIndexOf(d), 1); }
  if (!inArchive(dest)) return [];
  return paths.map(p => /^(?:(.*)\/)?openspec\/changes\/([^/]+)$/.exec(p)).filter(m => m && m[2] !== 'archive' && NAME.test(m[2]))
    .map(m => ({ name: m[2], root: m[1] ?? '' }));
}

/** Command segments, split at ; && || | & and new lines outside quotes only (github-issue-fixes D2, issue #4). The escape
 *  character is the backslash in Bash and the backtick in PowerShell, where a backslash is plain text. */
export function segments(text, ps = false) {
  const esc = ps ? '`' : '\\';
  const out = [];
  let cur = '', quote = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) { cur += c; if (c === quote) quote = null; else if (c === esc && quote === '"' && i + 1 < text.length) cur += text[++i]; continue; }
    if (c === '"' || c === "'") { quote = c; cur += c; continue; }
    if (c === esc && i + 1 < text.length && text[i + 1] !== '\n') { cur += c + text[++i]; continue; }
    const two = text.slice(i, i + 2);
    if (two === '&&' || two === '||') { out.push(cur); cur = ''; i++; continue; }
    if (c === '&' && (text[i - 1] === '>' || text[i + 1] === '>')) { cur += c; continue; } // 2>&1, &> are redirects
    if (c === ';' || c === '|' || c === '\n' || c === '&') { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  out.push(cur);
  return out.map(s => s.trim()).filter(Boolean);
}

/** Commands that only print or store their arguments: their quoted (and plain) text is never run. */
const PRINTERS = ['echo', 'printf', 'write-output', 'write-host', 'write-error', 'write-verbose', 'git', 'gh'];

/** What still runs inside a printing command: its subshells ($(...), and `...` in Bash) outside single quotes. An unclosed
 *  quote's text is kept whole, so a quote the parser misread never hides a command. */
function printerRuns(seg, ps) {
  const esc = ps ? '`' : '\\';
  let kept = '', quote = null, from = 0;
  for (let i = 0; i < seg.length; i++) {
    const c = seg[i];
    if (quote) { if (c === quote) quote = null; else if (quote === '"') { if (c === esc) i++; kept += c; } continue; }
    if (c === '"' || c === "'") { quote = c; from = i; continue; }
    kept += c;
  }
  const subs = [...kept.matchAll(ps ? /\$\(([^)]*)\)/g : /\$\(([^)]*)\)|`([^`]*)`/g)].map(m => m[1] ?? m[2]);
  return [...subs, quote ? seg.slice(from) : ''].join(' ; ');
}

/** Programs that run their quoted text as a script (bash -c, pwsh -Command, cmd /c, eval, node -e): only for these does
 *  quoted text, or a heredoc's body, count (smooth-worktrees D6). */
/** Each program, and the flag that makes it run its argument as a script (null: it always does). A heredoc fed to a
 *  program that reads a script from its input (`bash <<EOF`, `node <<EOF`, `python3 - <<EOF`) runs its body with no flag.
 *  Windows PowerShell runs a plain argument as a command, so `powershell` needs no flag. */
const SCRIPT_FLAGS = [
  [/^(bash|sh|zsh|dash|ksh|wsl)$/, /^-[a-z]*c$/, true],
  [/^powershell$/, null, true],
  [/^pwsh$/, /^-(c|command)$/i, true],
  [/^cmd$/, /^\/[ck]$/i, false],
  [/^(node|deno|bun)$/, /^(-e|--eval|-p|--print|eval)$/, true],
  [/^(python[0-9.]*|perl|ruby)$/, /^-[ce]$/, true],
  [/^(npx|npm)$/, /^(-c|--call)$/, false],
  [/^(su|script)$/, /^-c$/, false],
  [/^(eval|invoke-expression|iex|watch)$/, null, false],
];
function runsScript(ws, heredoc = false) {
  for (let i = 0; i < ws.length; i++) {
    const name = ws[i].replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();
    const hit = SCRIPT_FLAGS.find(([re]) => re.test(name));
    if (!hit) continue;
    const [, flag, feedable] = hit;
    if (!flag || (heredoc && feedable) || ws.slice(i + 1).some(w => flag.test(w))) return true;
  }
  return false;
}
const CLI = /(^|[\\/])openspec(\.cmd|\.ps1|\.exe)?$/i;

/** A command's text as it runs, without its quoted text: a quoted string with spaces becomes `_`, the CLI's quoted path
 *  ("$(npm prefix -g)/openspec") becomes `openspec`, and a quoted single word (--change "add-x") stays. Subshells inside
 *  double quotes are kept by printerRuns. */
function unquoted(seg, ps) {
  const esc = ps ? '`' : '\\';
  let view = '', quote = null, buf = '', from = 0;
  for (let i = 0; i < seg.length; i++) {
    const c = seg[i];
    if (quote) {
      if (c === quote) { view += CLI.test(buf) ? 'openspec' : /\s/.test(buf) ? '_' : buf; quote = null; buf = ''; }
      else if (quote === '"' && c === esc && (seg[i + 1] === '"' || seg[i + 1] === esc)) buf += seg[++i];
      else buf += c;
      continue;
    }
    if (c === esc && i + 1 < seg.length) { view += c + seg[++i]; continue; } // an escaped quote opens nothing
    if (c === '"' || c === "'") { quote = c; from = i; continue; }
    view += c;
  }
  return quote ? view + seg.slice(from) : view; // an unclosed quote is kept whole
}

/** The first heredoc marker (<<EOF, <<-'EOF') outside quotes, so a "<<x" in a commit message never hides later lines. */
function heredocMark(line) {
  const re = /(?<!<)<<(?!<)(-?)\s*(['"]?)([A-Za-z_][\w-]*)\2/g;
  for (const m of line.matchAll(re)) {
    let quote = null;
    for (let i = 0; i < m.index; i++) {
      const c = line[i];
      if (quote) { if (c === quote) quote = null; else if (quote === '"' && c === '\\') i++; }
      else if (c === '\\') i++;
      else if (c === '"' || c === "'") quote = c;
    }
    if (!quote) return m;
  }
  return null;
}

/** Bash heredoc bodies, dropped unless the heredoc feeds a program that runs it (bash <<EOF). */
function dropHeredocs(text) {
  const lines = text.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    out.push(lines[i]);
    const m = heredocMark(lines[i]);
    if (!m) continue;
    // Any command on the line may read the body: the one before << or one it is piped into (cat <<EOF | bash).
    const feeds = lines[i].split(/[;&|]/).some(part => runsScript(words(part), true));
    for (i++; i < lines.length; i++) {
      const end = (m[1] ? lines[i].replace(/^\t+/, '') : lines[i]).replace(/\r$/, '') === m[3];
      // A fed body is a script, maybe in another language (node, python): its quoted text counts too.
      if (end) out.push(lines[i]);
      else if (feeds) out.push(lines[i].replace(/["'`]/g, ' '));
      if (end) break;
    }
  }
  return out.join('\n');
}

/** `openspec` as a command word anywhere in the text: after a prefix (npx -y, env), in a wrapper shell's string, in a subshell. */
const OPENSPEC = /(?<![\w.-])openspec(?:\.cmd|\.ps1|\.exe)?["']?(?=\s)/gi;

/** The changes the openspec runs in a piece of text may archive. */
function openspecRuns(text) {
  const out = [];
  for (const m of text.matchAll(OPENSPEC)) {
    const rest = text.slice(m.index + m[0].length).split(/[;&|\n]/)[0];
    out.push(...openspecTarget(words(rest).map(w => w.replace(/^[("'`]+|[)"'`]+$/g, ''))));
  }
  return out;
}

/** The changes an openspec command may archive: `archive [flags] <name>` (every plain word, so a flag's value before the
 *  name never hides it), or `instructions archive` with `--change <name>` or the name right after it (the archive
 *  skill's first step, before it syncs main specs). */
function openspecTarget(args) {
  let i = 0;
  while ((args[i] ?? '').startsWith('-')) i++;
  args = args.slice(i);
  if (args[0] === 'archive') return args.slice(1).filter(a => !a.startsWith('-') && NAME.test(a));
  if (args[0] === 'instructions' && args[1] === 'archive') {
    const c = args.indexOf('--change');
    if (c > 0) return NAME.test(args[c + 1] ?? '') ? [args[c + 1]] : [];
    const eq = args.find(a => a.startsWith('--change='));
    if (eq) { const n = eq.slice('--change='.length); return NAME.test(n) ? [n] : []; }
    return NAME.test(args[2] ?? '') ? [args[2]] : [];
  }
  return [];
}

/**
 * The changes a command may archive, in order (callers keep only ones that exist). Line continuations are joined and
 * each segment (split outside quotes at ; && || | & and new lines) is read on its own, so one command's paths never mix
 * with another's. An openspec run counts wherever it is, except in the text of a printing command (a commit message, an
 * echo). A `cd` earlier in the same command is followed for relative paths. `shell` is the tool: Bash or PowerShell.
 * Each ref names the folder the command points the project at: a move's path before openspec/, or the last `cd`
 * ('' = the session's project folder), so an archive aimed at another checkout is checked there (verify S2).
 */
export function archiveRefs(command, shell = 'Bash') {
  const ps = /powershell/i.test(shell ?? '');
  const raw = String(command ?? '').replace(/\\\r?\n|`\r?\n/g, ' ');
  const text = ps ? raw : dropHeredocs(raw);
  const out = [];
  let base = '';
  for (const seg of segments(text, ps)) {
    const ws = words(seg);
    const verb = (ws[0] ?? '').toLowerCase();
    // Quoted text counts only when a program runs it as a script (smooth-worktrees D6); a printing command's never does.
    const runs = PRINTERS.includes(verb) ? printerRuns(seg, ps)
      : runsScript(words(seg)) ? seg
      : `${unquoted(seg, ps)} ; ${printerRuns(seg, ps)}`;
    out.push(...openspecRuns(runs).map(name => ({ name, root: base })));
    if (CDS.includes(verb)) { const to = ws.slice(1).find(w => !w.startsWith('-')); if (to) base = slash(join(base, to)); continue; }
    if (MOVERS.includes(verb)) out.push(...moved(ws, base));
    // `git mv` moves a change into the archive like mv does; git's own options (-C <dir>, -c <x>) come before it.
    if (/^git(\.exe)?$/.test(verb)) {
      let i = 1, root = base;
      for (; i < ws.length && ws[i].startsWith('-'); i++) {
        if (ws[i] === '-C') root = slash(join(root, ws[++i] ?? ''));
        else if (ws[i] === '-c' || ws[i] === '--git-dir' || ws[i] === '--work-tree') i++;
      }
      if ((ws[i] ?? '').toLowerCase() === 'mv') out.push(...moved(ws.slice(i), root));
    }
  }
  const seen = new Set();
  return out.filter(r => r.name && !seen.has(`${r.root}\n${r.name}`) && seen.add(`${r.root}\n${r.name}`));
}

/** The changes a command may archive, in order (names only; callers keep only ones that exist). */
export const archiveTargets = (command, shell) => [...new Set(archiveRefs(command, shell).map(r => r.name))];

/** Kept for callers of the single form: the first change a command may archive, or null. */
export const archiveTarget = command => archiveTargets(command)[0] ?? null;

/** A ref's project: the session's, or the nearest project at or above the folder the command named, as openspec finds
 *  it (Git Bash /c/... read as C:/...). */
function refDir(root, projectDir) {
  if (!root) return projectDir;
  const r = process.platform === 'win32' ? root.replace(/^\/([a-z])(\/|$)/i, '$1:/') : root;
  return hookDir({ cwd: path.resolve(projectDir, r) }, {});
}

/** The change an archive command names in a kit project, with that project's folder, or null. */
function archived(event, projectDir) {
  if (event?.tool_name && !SHELLS.includes(event.tool_name)) return null;
  for (const { name, root } of archiveRefs(event?.tool_input?.command, event?.tool_name)) {
    const dir = refDir(root, projectDir);
    if (isKitProject(dir) && fs.existsSync(path.join(dir, 'openspec', 'changes', name))) return { change: name, dir };
  }
  return null;
}

/** Does the project's OpenSpec config hold the kit's after-archive close action (kit-close D2)? A line check, no YAML parser. */
export function hasCloseAction(projectDir) {
  for (const f of ['config.yaml', 'config.yml']) {
    let t;
    try { t = fs.readFileSync(path.join(projectDir, 'openspec', f), 'utf8'); } catch { continue; }
    return /^lifecycle:/m.test(t) && /^\s+kit-close:\s*$/m.test(t) && /^\s+action:\s*kit-close\s*$/m.test(t);
  }
  return false;
}

/** On an allowed archive: reminders about open decisions (build-readiness D6) and the docs page (kit-docs D5), or null.
 *  Never a block. */
export function reminder(event, projectDir) {
  const hit = archived(event, projectDir);
  if (!hit || gate(event, projectDir)) return null;
  const { change } = hit;
  projectDir = hit.dir;
  const parts = [];
  const line = openLine(decisionStatus({ dir: projectDir, change }));
  if (line) parts.push(`Kit reminder for "${change}": ${line} (openspec/changes/${change}/decisions.md). Tell the user; the archive is not blocked.`);
  // High-risk change without the user's OK before merge: shown like an open decision, never a block (build-safeguards D7).
  if (verifyStatus({ dir: projectDir, change }).okPending) parts.push(`Kit reminder for "${change}": this is a high-risk change and the user's OK before merge isn't recorded yet (verify.mjs ok). Tell the user; the archive is not blocked.`);
  // kit-close D3 (spec: quality-gates "Docs page rebuild at archive"): suggest /kit:close, which rebuilds the docs page.
  // With the kit's lifecycle action in the OpenSpec config, the archive workflow offers it itself; a plain
  // `openspec archive` doesn't, and the hook can't tell the two apart, so the line says when to skip it.
  const docs = fs.existsSync(path.join(projectDir, knowledgeRel(projectDir), 'docs')) ? ' It rebuilds the docs page (this project uses the living docs),' : ' It';
  const what = `${docs} updates the roadmap, offers a report, commits, then asks once before merging back, pushing and removing the worktree.`;
  parts.push(hasCloseAction(projectDir)
    ? `Kit reminder: after the archive (spec sync), if OpenSpec's archive workflow didn't already offer the kit's close action, suggest /kit:close ${change} to the user.${what}`
    : `Kit reminder: after the archive (spec sync), suggest /kit:close ${change} to the user.${what}`);
  return parts.length ? parts.join(' ') : null;
}

/** Pure decision: null = allow, or a deny reason. */
export function gate(event, projectDir) {
  const hit = archived(event, projectDir); // null when it isn't one, or the change doesn't exist (openspec reports it)
  if (!hit) return null;
  const { change, dir } = hit;
  const s = verifyStatus({ dir, change, checkCode: true });
  if (s.status === 'pass' || s.status === 'overridden') {
    // Code changed after verify: its result no longer speaks for this code (health trial F01, 2026-12-18).
    const c = s.changedAfter ?? [];
    if (!c.length) return null;
    return `Archive blocked by the kit: code changed after /kit:verify for "${change}" (verified at ${s.commit}; changed since: ${c.slice(0, 5).join(', ')}${c.length > 5 ? ` and ${c.length - 5} more` : ''}). Re-run /kit:verify, then archive.`;
  }
  if (s.status === 'missing') return `Archive blocked by the kit: change "${change}" has no verify report. Run /kit:verify first, then archive.`;
  return `Archive blocked by the kit: /kit:verify failed for "${change}" (${s.hard.join('; ')}). Fix it and re-run /kit:verify, or ask the user whether to override with a reason.`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let raw = '';
  process.stdin.on('data', d => (raw += d)).on('end', () => {
    try {
      const ev = JSON.parse(raw || '{}');
      const dir = hookDir(ev);
      const reason = gate(ev, dir);
      if (reason) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } }));
      else {
        // No permissionDecision: normal permissions still apply (trial: evals/trials/build-readiness-hooks.md).
        const context = reminder(ev, dir);
        if (context) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: context } }));
      }
    } catch (e) {
      // Never break the session over a hook error, but never fail open in silence either (health review): when the
      // command may be an archive, the agent is told the gate couldn't check it.
      if (/archive/i.test(raw)) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: `The kit's archive gate couldn't check this command (${String(e?.message ?? e).slice(0, 200)}), so it didn't block it. Tell the user, and make sure /kit:verify passed before archiving.` } }));
    }
  });
}
