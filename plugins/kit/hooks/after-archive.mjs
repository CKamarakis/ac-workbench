// Once a change has been archived, tells the agent to ask whether to close it now (offer-close-after-archive D1-D3; spec:
// quality-gates "Docs page rebuild at archive", "Close question only after a finished archive").
// It compares the folders, never the command's text: before a command that mentions "archive" (PreToolUse) it notes which
// changes are active, and after it (PostToolUse, or PostToolUseFailure when a later part of the command failed) a change
// that went from active to archived is the one just archived. Never blocks. Inert outside kit projects. Zero dependencies.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasCloseAction } from './archive-gate.mjs';
import { knowledgeRel } from '../scripts/knowledge.mjs';
import { readAgreement } from '../scripts/agreement.mjs';
import { isKitProject, projectDir as hookDir } from './kit-project.mjs';

const CLOSE = fileURLToPath(new URL('../scripts/close.mjs', import.meta.url)).replace(/\\/g, '/');
// Change names are kebab-case. Any other name is skipped: it would end up in a command the agent runs (verify S1).
const DATED = /^\d{4}-\d{2}-\d{2}-([a-z0-9][a-z0-9-]*)$/;
const dirs = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };

// Git commands that bring an archive made elsewhere into this checkout archive nothing themselves. A merge back is seen
// in the folders (justArchived). This skips the rest, such as a pull, unless the command also has something that archives.
const GIT_MOVES = /\bgit(\.exe)?\b[^;&|\n]*\s(merge|pull|checkout|switch|rebase|reset|restore|stash|cherry-pick|revert)\b/i;
const ARCHIVES = /\bopenspec\b[^;&|\n]*\sarchive\b|(^|[\s;&|(])(mv|move|move-item|mi)\s/i;

/** Whether a command is worth a look: Bash or PowerShell, and it mentions an archive. */
export function mayArchive(event) {
  const command = String(event?.tool_input?.command ?? '');
  return ['Bash', 'PowerShell'].includes(event?.tool_name) && /archive/i.test(command) && (!GIT_MOVES.test(command) || ARCHIVES.test(command));
}

/** The active and archived change folders of the session's project, the project Claude Code was started in and its worktrees. */
export function snapshot(projectDir, env = process.env) {
  const root = hookDir({}, env); // where Claude Code was started
  const trees = path.join(root, '.claude', 'worktrees');
  const all = [projectDir, root, ...dirs(trees).map(n => path.join(trees, n))].map(d => path.resolve(d));
  const out = {};
  for (const dir of new Set(all)) {
    if (!isKitProject(dir, env)) continue;
    const changes = path.join(dir, 'openspec', 'changes');
    out[dir] = { active: dirs(changes).filter(n => n !== 'archive'), archived: dirs(path.join(changes, 'archive')) };
  }
  return out;
}

/** Changes that went from active to archived between two snapshots: [{ name, ref, dir }]. ref is the name for commands:
 *  the dated folder when an older archive has the same name (verify C6). An archive another checkout already had before the
 *  command came in with a merge, so it doesn't count. */
export function justArchived(before, after) {
  const out = [];
  const had = (folder, dir) => Object.entries(before ?? {}).some(([d, s]) => d !== dir && s.archived.includes(folder));
  for (const [dir, b] of Object.entries(before ?? {})) {
    const a = after[dir];
    if (!a) continue;
    for (const folder of a.archived) {
      const name = DATED.exec(folder)?.[1];
      if (name && !b.archived.includes(folder) && b.active.includes(name) && !a.active.includes(name) && !had(folder, dir)) out.push({ name, ref: a.archived.filter(n => DATED.exec(n)?.[1] === name).length > 1 ? folder : name, dir });
    }
  }
  return out;
}

/** What the agent is told once changes are archived, or null. */
export function closeMessage(archived) {
  const parts = archived.filter(a => !/["$`\r\n]/.test(a.dir)).map(({ name, ref, dir }) => {
    const docs = fs.existsSync(path.join(dir, knowledgeRel(dir), 'docs')) ? 'rebuilds the docs page, ' : '';
    return [
      ...(readAgreement(dir, name) ? [`Kit: the user's OK before merge for "${name}" named the steps after the archive. First run \`node "${CLOSE}" facts --dir "${dir.replace(/\\/g, '/')}" --change ${ref}\`. When it prints an "agreed" line, run /kit:close ${ref} without asking whether to close. Otherwise:`] : []),
      `Kit: "${name}" is archived now. End your reply by telling the user so, and ask once whether to close it now.`,
      `On a yes, run /kit:close ${ref} yourself (Skill tool, kit:close): it updates the roadmap, ${docs}offers a report, commits, then asks once before merging back, pushing and removing the worktree.`,
      `On a no, run \`node "${CLOSE}" not-now --dir "${dir.replace(/\\/g, '/')}" --change ${ref}\` and don't ask about it again.`,
      ...(hasCloseAction(dir) ? ["If OpenSpec's archive workflow offers the kit's close action, that is the same question, so ask only once."] : []),
      'If the user already asked to close it, run it without asking.',
    ].join(' ');
  });
  return parts.length ? parts.join('\n') : null;
}

const KEPT = 'kit-before-archive-';
/** Where the snapshot waits while the command runs, or null without a usable tool call ID. */
const keptFile = event => (/^[\w-]{1,128}$/.test(event?.tool_use_id ?? '') ? path.join(os.tmpdir(), `${KEPT}${event.tool_use_id}.json`) : null);

/** Snapshots whose command never finished (declined, or stopped) are removed after a day. */
function dropOld() {
  for (const n of fs.readdirSync(os.tmpdir()).filter(n => n.startsWith(KEPT))) {
    const f = path.join(os.tmpdir(), n);
    try { if (Date.now() - fs.statSync(f).mtimeMs > 86400000) fs.rmSync(f); } catch { /* another session removed it */ }
  }
}

/** One hook event: keeps the snapshot before the command, and returns the message after it (or null). */
export function handle(event, env = process.env) {
  if (!mayArchive(event)) return null;
  const file = keptFile(event);
  if (!file) return null;
  const dir = hookDir(event, env);
  if (event.hook_event_name === 'PreToolUse') {
    dropOld();
    const before = snapshot(dir, env);
    if (Object.values(before).some(s => s.active.length)) fs.writeFileSync(file, JSON.stringify(before));
    return null;
  }
  if (!fs.existsSync(file)) return null;
  const before = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.rmSync(file, { force: true });
  // Another session may archive in its own worktree meanwhile: a change outside this session's folder counts only when
  // the command names it or its worktree.
  const said = String(event.tool_input.command);
  const mine = c => c.dir === path.resolve(dir) || said.includes(c.name) || said.includes(path.basename(c.dir));
  return closeMessage(justArchived(before, snapshot(dir, env)).filter(mine));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let raw = '';
  process.stdin.on('data', d => (raw += d)).on('end', () => {
    try {
      const ev = JSON.parse(raw || '{}');
      const context = handle(ev);
      if (context) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: ev.hook_event_name, additionalContext: context } }));
    } catch { /* a suggestion only: /kit:next offers close too */ }
  });
}
