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
import { decisionStatus, openLine } from '../scripts/decisions.mjs';
import { isKitProject, projectDir as hookDir } from './kit-project.mjs';

const ARCHIVE = /\bopenspec(?:\.cmd)?["']?\s+archive((?:\s+-{1,2}[\w-]+)*)\s+([a-z0-9][a-z0-9-]*)/;
// The archive skill's first step, before it syncs main specs (verify, code review): `openspec instructions archive`.
const INSTRUCTIONS = /\bopenspec(?:\.cmd)?["']?\s+instructions\s+archive\b(?:[^;&|\n]*?--change[=\s]+["']?([a-z0-9][a-z0-9-]*)|\s+["']?([a-z0-9][a-z0-9-]*))/;
const MOVERS = ['mv', 'move', 'move-item', 'mi'];
const CDS = ['cd', 'set-location', 'sl', 'pushd'];
const SHELLS = ['Bash', 'PowerShell'];
const NAME = /^[a-z0-9][a-z0-9-]*$/;

/** Shell words of one command segment, quotes removed (enough for paths; not a full shell parser). */
const words = s => [...s.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(m => m[1] ?? m[2] ?? m[3]);
const slash = p => p.replace(/\\/g, '/').replace(/\/+$/, '');
const join = (base, p) => (!base || /^([a-z]:)?\//i.test(p) ? p : `${base}/${p}`);

/** Changes a move segment archives: a source openspec/changes/<name> and a destination under changes/archive/. */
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
  return paths.map(p => /(?:^|\/)openspec\/changes\/([^/]+)$/.exec(p)?.[1]).filter(n => n && n !== 'archive' && NAME.test(n));
}

/**
 * The changes a command may archive, in order (callers keep only ones that exist). Line continuations are joined and
 * each segment (split at ; && || | and new lines) is read on its own, so one command's paths never mix with another's.
 * A `cd` earlier in the same command is followed for relative paths.
 */
export function archiveTargets(command) {
  const text = String(command ?? '').replace(/\\\r?\n|`\r?\n/g, ' ');
  const out = [];
  for (const m of [ARCHIVE.exec(text), INSTRUCTIONS.exec(text)]) if (m) out.push(m[2] ?? m[1]);
  let base = '';
  for (const seg of text.split(/\r?\n|;|&&|\|\||\|/)) {
    const ws = words(seg.trim());
    const verb = (ws[0] ?? '').toLowerCase();
    if (CDS.includes(verb)) { const to = ws.slice(1).find(w => !w.startsWith('-')); if (to) base = slash(join(base, to)); continue; }
    if (MOVERS.includes(verb)) out.push(...moved(ws, base));
  }
  return [...new Set(out.filter(Boolean))];
}

/** Kept for callers of the single form: the first change a command may archive, or null. */
export const archiveTarget = command => archiveTargets(command)[0] ?? null;

/** The change an archive command names in a kit project, or null. */
function archived(event, projectDir) {
  if (!isKitProject(projectDir)) return null;
  if (event?.tool_name && !SHELLS.includes(event.tool_name)) return null;
  return archiveTargets(event?.tool_input?.command).find(c => fs.existsSync(path.join(projectDir, 'openspec', 'changes', c))) ?? null;
}

/** On an allowed archive: reminders about open decisions (build-readiness D6) and the docs page (kit-docs D5), or null.
 *  Never a block. */
export function reminder(event, projectDir) {
  const change = archived(event, projectDir);
  if (!change || gate(event, projectDir)) return null;
  const parts = [];
  const line = openLine(decisionStatus({ dir: projectDir, change }));
  if (line) parts.push(`Kit reminder for "${change}": ${line} (openspec/changes/${change}/decisions.md). Tell the user; the archive is not blocked.`);
  // High-risk change without the user's OK before merge: shown like an open decision, never a block (build-safeguards D7).
  if (verifyStatus({ dir: projectDir, change }).okPending) parts.push(`Kit reminder for "${change}": this is a high-risk change and the user's OK before merge isn't recorded yet (verify.mjs ok). Tell the user; the archive is not blocked.`);
  if (fs.existsSync(path.join(projectDir, 'knowledge', 'docs'))) {
    const kit = process.env.CLAUDE_PLUGIN_ROOT || '${CLAUDE_PLUGIN_ROOT}';
    parts.push(`Kit reminder: this project uses the living docs. After the archive (spec sync), ask the user whether to rebuild the docs page (node "${kit}/scripts/docs.mjs" build --dir .) and include knowledge/docs/index.html in the archive commit.`);
  }
  return parts.length ? parts.join(' ') : null;
}

/** Pure decision: null = allow, or a deny reason. */
export function gate(event, projectDir) {
  const change = archived(event, projectDir); // null when it isn't one, or the change doesn't exist (openspec reports it)
  if (!change) return null;
  const s = verifyStatus({ dir: projectDir, change });
  if (s.status === 'pass' || s.status === 'overridden') return null;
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
    } catch { /* never break the session over a hook error */ }
  });
}
