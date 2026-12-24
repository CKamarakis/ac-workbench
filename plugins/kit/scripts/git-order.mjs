// Which of several files reached the main branch later (several-people D3): used to pick the one to renumber when two
// loose ends or two milestones share an ID after a merge. Git only, read-only. Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { locate } from './locate.mjs';

// Through locate, so Windows without git on PATH still works. With no git, every call fails and the callers fall back.
let gitExe;
const git = (dir, args) => {
  const exe = (gitExe ??= locate('git')?.path ?? '');
  return exe ? spawnSync(exe, args, { cwd: path.resolve(dir), encoding: 'utf8' }) : { status: 1, stdout: '', stderr: 'git not found' };
};

/** The main branch: main, else master, else the remote's default, else the current branch. */
export function mainRef(dir) {
  for (const ref of ['refs/heads/main', 'refs/heads/master', 'refs/remotes/origin/HEAD']) if (git(dir, ['rev-parse', '--verify', '--quiet', ref]).status === 0) return ref;
  return 'HEAD';
}

/** One form for a path from git and one from Node (drive letter case, 8.3 names, symlinked folders). */
export function samePath(f) {
  let p = path.resolve(f);
  try { p = fs.realpathSync.native(p); } catch { /* not on disk: as given */ }
  return process.platform === 'win32' ? p.toLowerCase() : p;
}

/** Newest first along main's first-parent history: a file merged in from a branch shows up at the merge commit, so it
 *  counts as added later. A file not on main yet isn't listed. Null when git can't tell. */
export function addedOrder(dir, files) {
  const r = git(dir, ['log', mainRef(dir), '--first-parent', '--diff-filter=A', '--name-only', '--format=', '--', ...files]);
  if (r.status !== 0) return null;
  const top = git(dir, ['rev-parse', '--show-toplevel']).stdout.trim();
  return r.stdout.split(/\r?\n/).filter(Boolean).map(n => samePath(path.resolve(top, n)));
}

/** The file added later: rank by main's history (not on main yet is newest), then `tie` (a compare function). */
export function laterOf(dir, list, fileOf, tie = () => 0) {
  const order = addedOrder(dir, list.map(fileOf)) ?? [];
  const rank = x => { const at = order.indexOf(samePath(fileOf(x))); return at === -1 ? Infinity : order.length - at; };
  return [...list].sort((a, b) => rank(a) - rank(b) || tie(a, b)).at(-1);
}
