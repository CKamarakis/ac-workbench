// Shared by the kit's hooks (kit-debt-fixes, L17): whether a folder is a kit project, and which folder a hook event
// is about. Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';

const stamped = dir => !!dir && fs.existsSync(path.join(dir, '.claude', 'kit.json'));
const isDir = p => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const inside =(dir, root) => { const r = path.relative(path.resolve(root), path.resolve(dir)); return !r.startsWith('..') && !path.isAbsolute(r); };

/** True when the folder holds `.claude/kit.json`, or sits inside the folder Claude Code was started in and that one
 *  does: a worktree under .claude/worktrees/ whose stamp isn't committed (github-issue-fixes D1). Inert everywhere else. */
export function isKitProject(dir, env = process.env) {
  if (!dir) return false;
  if (stamped(dir)) return true;
  const root = env.CLAUDE_PROJECT_DIR;
  return !!root && stamped(root) && inside(dir, root);
}

/** The project folder for a hook event: the nearest folder at or above the event's cwd that holds `.claude/kit.json`
 *  or `openspec/`, so a session in a worktree reads the worktree (CLAUDE_PROJECT_DIR stays on the main checkout there:
 *  checked 2026-11-28, github-issue-fixes task 1.1). None found: CLAUDE_PROJECT_DIR, else the event's cwd, else the
 *  process's. */
export function projectDir(event, env = process.env) {
  const cwd = event?.cwd;
  if (cwd) {
    for (let d = path.resolve(cwd); ; d = path.dirname(d)) {
      if (stamped(d) || isDir(path.join(d, 'openspec'))) return d;
      if (path.dirname(d) === d) break;
    }
  }
  return env.CLAUDE_PROJECT_DIR || cwd || process.cwd();
}
