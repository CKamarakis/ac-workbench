// Which of several files reached the main branch later (several-people D3): used to pick the one to renumber when two
// loose ends or two milestones share an ID after a merge. Git only, read-only. Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { locate } from './locate.mjs';

// Through locate, so Windows without git on PATH still works. With no git, every call fails and the callers fall back.
let gitExe;
const git = (dir, args, opts = {}) => {
  const exe = (gitExe ??= locate('git')?.path ?? '');
  return exe ? spawnSync(exe, args, { cwd: path.resolve(dir), encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, ...opts }) : { status: 1, stdout: '', stderr: 'git not found' };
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

// git's own message when main is merged into a branch: "Merge branch 'main' into x", "Merge remote-tracking branch
// 'origin/main' into x", or git pull's "Merge branch 'main' of <url>". At such a commit main's own history is the second
// parent, so a branch merged that way and then pushed to main doesn't look as if it was there first.
// Only the real main branch's name counts: a branch called x/main, or master next to main, is an ordinary branch.
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mainInto = name => new RegExp(`^Merge (?:branch '${esc(name)}'|remote-tracking branch 'origin/${esc(name)}')(?: of \\S+)?(?: into |$)`);

/** The main branch's short name ("main"), following origin/HEAD to the branch it points at. */
function mainName(dir, ref) {
  if (ref.startsWith('refs/heads/')) return ref.slice('refs/heads/'.length);
  const to = git(dir, ['symbolic-ref', '--quiet', ref]).stdout.trim();
  return (to || ref).replace(/^refs\/remotes\/[^/]+\//, '');
}

/** Main's own line, newest first, each commit with the parent it follows: the first parent, but the second where the
 *  commit merged main into a branch. Null when git can't tell. */
function mainLine(dir) {
  const ref = mainRef(dir);
  const r = git(dir, ['log', ref, '--format=%H %P%x09%s']);
  if (r.status !== 0) return null;
  const MAIN_INTO = mainInto(mainName(dir, ref));
  const by = new Map();
  let tip = null;
  for (const line of r.stdout.split(/\r?\n/).filter(Boolean)) {
    const [ids, subject = ''] = line.split('\t');
    const [c, ...parents] = ids.split(' ');
    tip ??= c;
    by.set(c, { parents, subject });
  }
  const out = [];
  const seen = new Set();
  for (let c = tip; c && by.has(c) && !seen.has(c);) {
    seen.add(c);
    const { parents, subject } = by.get(c);
    const from = parents.length > 1 && MAIN_INTO.test(subject) ? parents[1] : parents[0];
    out.push([c, from]);
    c = from;
  }
  return out;
}

/** Newest first along main's own line: a file merged in from a branch shows up at the merge commit, so it counts as
 *  added later, and a branch that merged main in before it was pushed counts from that push. A file not on main yet
 *  isn't listed. Null when git can't tell. */
export function addedOrder(dir, files) {
  const line = mainLine(dir);
  if (!line) return null;
  const input = line.map(([c, from]) => (from ? `${c} ${from}` : c)).join('\n') + '\n';
  const r = git(dir, ['diff-tree', '--stdin', '--root', '-r', '--name-only', '--diff-filter=A', '--no-renames', '--', ...files], { input });
  if (r.status !== 0) return null;
  const top = git(dir, ['rev-parse', '--show-toplevel']).stdout.trim();
  return r.stdout.split(/\r?\n/).filter(n => n && !/^[0-9a-f]{40,64}$/.test(n)).map(n => samePath(path.resolve(top, n)));
}

/** Oldest first, by main's history (not on main yet is newest), then `tie` (a compare function). `fileOf` may give
 *  several paths for one item (where it is and where it was, such as milestones/ and done/): the oldest add counts, so a
 *  move is never an arrival. */
export function byArrival(dir, list, fileOf, tie = () => 0) {
  const paths = x => [].concat(fileOf(x));
  const order = addedOrder(dir, list.flatMap(paths)) ?? [];
  const rank = x => { const at = Math.max(...paths(x).map(f => order.lastIndexOf(samePath(f)))); return at === -1 ? Infinity : order.length - at; };
  return [...list].sort((a, b) => rank(a) - rank(b) || tie(a, b));
}

/** The one to renumber: the second to arrive. Of two that's the later one. Of three or more, one run each gives the
 *  new IDs in the order the items arrived. */
export const laterOf = (dir, list, fileOf, tie) => byArrival(dir, list, fileOf, tie)[1] ?? list[0];
