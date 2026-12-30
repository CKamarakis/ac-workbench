// What the other checkouts of this project on this computer are doing (other-builds, issue #7; spec: project-status
// "Other builds in status", skill-routing "Waiting for another change", quality-gates "Another test run is named").
// Builds are read from git's worktrees and waiting from a `Waits for:` line in each proposal, so there is no list that
// goes stale. Only a verify run writes: one file per run in the git folder, which stops counting when its process is
// gone. Used by status, next, close and verify. Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { locate } from './locate.mjs';

const NAME = /^[a-z0-9][a-z0-9-]*$/; // change names end up in commands the agent runs
const DAY = 864e5;
const posix = p => p.split(path.sep).join('/');
const read = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const dirs = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };
const real = d => { try { return fs.realpathSync.native(path.resolve(d)); } catch { return path.resolve(d); } };
const git = (dir, args) => { const r = spawnSync(locate('git')?.path ?? 'git', args, { cwd: dir, encoding: 'utf8', timeout: 30000 }); return r.status === 0 ? r.stdout.trim() : null; };

/** The changes a proposal waits for, from its line `Waits for: add-a, add-b`. */
export function waitsFor(proposal) {
  const m = /^[ \t]*(?:[-*][ \t]+)?(?:\*\*)?Waits for:(?:\*\*)?[ \t]*(.+)$/im.exec(proposal ?? '');
  if (!m) return [];
  return [...new Set(m[1].split(/,|\sand\s/).map(x => x.replace(/[`*]/g, '').trim().replace(/\.$/, '')).filter(x => NAME.test(x)))];
}

const activeIn = root => dirs(path.join(root, 'openspec', 'changes')).filter(n => n !== 'archive' && NAME.test(n));
const archivedIn = root => dirs(path.join(root, 'openspec', 'changes', 'archive')).map(n => n.replace(/^\d{4}-\d{2}-\d{2}-/, ''));

/** Every checkout of the project, the main one first: { root, folder, branch, active, archived, here }. No git: this folder only. */
function checkouts(dir) {
  dir = real(dir);
  const [top, list] = [git(dir, ['rev-parse', '--show-toplevel']), git(dir, ['worktree', 'list', '--porcelain'])];
  const one = (root, folder, branch, here) => ({ root, folder, branch, here, active: activeIn(root), archived: archivedIn(root) });
  if (top == null || list == null) return [one(dir, 'the main checkout', null, true)];
  const sub = path.relative(real(top), dir);
  const all = list.split(/\r?\n\r?\n/).map(b => ({ path: /^worktree (.+)$/m.exec(b)?.[1], branch: /^branch refs\/heads\/(.+)$/m.exec(b)?.[1] ?? null })).filter(w => w.path);
  const main = all.length ? real(all[0].path) : dir;
  return all.map((w, i) => ({ w, i, at: real(w.path) })).filter(x => fs.existsSync(x.at)).map(({ w, i, at }) => {
    const rel = path.relative(main, at);
    return one(path.join(at, sub), i === 0 ? 'the main checkout' : rel.startsWith('..') || path.isAbsolute(rel) ? posix(at) : posix(rel), w.branch, at === real(top));
  });
}

const proposalOf = (c, n) => read(path.join(c.root, 'openspec', 'changes', n, 'proposal.md'));
function tasksOf(c, n) {
  const marks = [...(read(path.join(c.root, 'openspec', 'changes', n, 'tasks.md')) ?? '').matchAll(/^\s*[-*]\s+\[([ xX])\]/gm)];
  return { done: marks.filter(m => m[1] !== ' ').length, total: marks.length };
}
const isOwn = (c, n) => c.branch === `wt/${n}` || c.folder.endsWith(`.claude/worktrees/${n}`);

/**
 * Every build under way: { change, folder, here, state: open | archived, done, total }. A worktree has every change main
 * has, so it counts as building one only when it is named after it, has it while main doesn't, or has more tasks done.
 * archived: archived there and not in main yet.
 */
function buildsIn(all) {
  const [main, ...rest] = all, out = [];
  for (const c of rest) {
    for (const n of c.active) {
      const t = tasksOf(c, n);
      if (isOwn(c, n) || !(main.active.includes(n) || main.archived.includes(n)) || (main.active.includes(n) && t.done > tasksOf(main, n).done)) out.push({ change: n, folder: c.folder, here: c.here, state: 'open', ...t });
    }
    for (const n of new Set(c.archived)) if (isOwn(c, n) && !c.active.includes(n) && !main.archived.includes(n)) out.push({ change: n, folder: c.folder, here: c.here, state: 'archived', done: 0, total: 0 });
  }
  for (const n of main.active) {
    const t = tasksOf(main, n);
    if (t.done && !out.some(b => b.change === n)) out.push({ change: n, folder: main.folder, here: main.here, state: 'open', ...t });
  }
  return out;
}

/** What `change` waits for: [{ name, state: open | merged | unknown, here }]. merged: archived in the main checkout, and
 *  not active there again. here: this checkout has that archive too. */
function waitsOf(all, change) {
  const main = all[0], at = all.find(c => c.here) ?? main;
  // The worktree that builds it has the newest text, then this checkout, then any other.
  const from = [...all.filter(c => isOwn(c, change)), at, ...all].find(c => c.active.includes(change));
  return waitsFor(from ? proposalOf(from, change) : null).filter(n => n !== change).map(name => ({
    name, here: at.archived.includes(name),
    state: main.archived.includes(name) && !main.active.includes(name) ? 'merged' : all.some(c => c.active.includes(name) || c.archived.includes(name)) ? 'open' : 'unknown',
  }));
}

const waitText = w => (w.state === 'merged' ? `${w.name}, which is merged now` : w.state === 'open' ? `${w.name}, which isn't merged yet` : `${w.name}, but no change with that name was found`);
const linesFor = (change, waits) => waits.map(w => (w.state === 'merged' ? `${w.name}, which ${change} waited for, is merged now${w.here ? '' : '. Bring main into this branch to build on it'}` : `${change} waits for ${waitText(w)}`));

/** One line per change that `change` waits for. [] when it waits for none. */
export const waitLines = (dir, change) => linesFor(change, waitsOf(checkouts(dir), change));

/** For status: builds in other checkouts, verify runs going now, and what this checkout's own changes wait for. */
export function others(dir) {
  const all = checkouts(dir), at = all.find(c => c.here) ?? all[0];
  const builds = buildsIn(all).filter(b => !b.here).map(b => ({ ...b, waits: b.state === 'open' ? waitsOf(all, b.change) : [] }));
  const mine = at.active.filter(n => !builds.some(b => b.change === n));
  return { builds, testing: testRuns(dir), waits: mine.flatMap(n => linesFor(n, waitsOf(all, n))) };
}

export function buildLine(b) {
  return [b.change, b.folder, b.state === 'archived' ? 'archived there, not merged yet' : `${b.done} of ${b.total} tasks done`, ...b.waits.map(w => `waits for ${waitText(w)}`)].join(' | ');
}

/** Open changes that wait for `change`: [{ change, folder, still }], one each, with the folder where it is built and the
 *  other changes it still waits for. */
export function waiters(dir, change) {
  const all = checkouts(dir), builds = buildsIn(all);
  return [...new Set(all.flatMap(c => c.active))].filter(n => n !== change && !(all[0].archived.includes(n) && !all[0].active.includes(n)))
    .map(n => ({ n, waits: waitsOf(all, n) })).filter(x => x.waits.some(w => w.name === change))
    .map(({ n, waits }) => ({ change: n, folder: builds.find(b => b.change === n)?.folder ?? all.find(c => c.active.includes(n)).folder, still: waits.filter(w => w.name !== change && w.state !== 'merged').map(w => w.name) }));
}

/** Every other change that isn't finished, in any checkout: [{ name, proposals }]. One that is archived here or in main is
 *  finished, though an older worktree may still have it active. For close: does a PRD or a milestone have more work? */
export function otherChanges(dir, change) {
  const all = checkouts(dir), main = all[0], at = all.find(c => c.here) ?? main;
  const names = new Set([...at.active, ...main.active.filter(n => !at.archived.includes(n)), ...all.flatMap(c => c.active).filter(n => !at.archived.includes(n) && !main.archived.includes(n))]);
  names.delete(change);
  return [...names].map(name => ({ name, proposals: all.filter(c => c.active.includes(name)).map(c => proposalOf(c, name)) }));
}

/** Is this change in the main checkout's archive? */
export const isMerged = (dir, change) => checkouts(dir)[0].archived.includes(change);

// ---------- verify runs going now ----------

function runsDir(dir) {
  const common = git(dir, ['rev-parse', '--git-common-dir']);
  return common == null ? null : path.join(path.resolve(dir, common), 'kit-tests');
}
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
/** The notes that still count: a live process, less than a day old. A stopped or crashed run drops out by itself. */
function notes(folder) {
  let names = [];
  try { names = fs.readdirSync(folder).filter(n => /^\d+\.json$/.test(n)); } catch { /* none */ }
  return names.map(n => {
    let r = null;
    // Read again when it's broken: on Windows a live run's note can be read half written.
    for (let i = 0; i < 3 && !r; i++) { if (i) pause(30); try { r = JSON.parse(fs.readFileSync(path.join(folder, n), 'utf8')); } catch { /* broken: doesn't count */ } }
    const live = r && Number.isInteger(r.pid) && r.pid > 0 && NAME.test(r.change ?? '') && Math.abs(Date.now() - Date.parse(r.since)) < DAY && alive(r.pid);
    return { file: path.join(folder, n), run: live ? r : null };
  });
}
/** Writes this process's note in one step, so another session never reads half of it. */
function write(folder, change, dir, state, since = Date.now()) {
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, `${process.pid}.json`), tmp = `${file}.tmp`;
  const text = JSON.stringify({ pid: process.pid, change, dir: posix(path.resolve(dir)), state, since: new Date(since).toISOString() });
  fs.writeFileSync(tmp, text);
  // Windows refuses the rename while another session has the file open for reading: write it directly then.
  try { fs.renameSync(tmp, file); } catch { fs.writeFileSync(file, text); fs.rmSync(tmp, { force: true }); }
  return () => { try { fs.rmSync(file, { force: true }); } catch { /* its process ends, so it stops counting */ } };
}

/** Verify runs whose tests run now: [{ pid, change, dir, state, since }]. This process only with `self`. */
export function testRuns(dir, { self = false } = {}) {
  const folder = runsDir(dir);
  return folder ? notes(folder).map(n => n.run).filter(r => r && r.state === 'running' && (self || r.pid !== process.pid)) : [];
}

export function runText(r) {
  const t = new Date(r.since), two = n => String(n).padStart(2, '0');
  return `${r.change} in ${String(r.dir).replace(/[\r\n]/g, ' ')}, since ${two(t.getHours())}:${two(t.getMinutes())}`;
}

/**
 * Notes that this process runs tests now, for the other worktrees. With `wait` it first waits until no other run is going
 * and no one who asked earlier is still waiting, at most `limitMs`. The waiting note becomes the running note in one step,
 * so two sessions that wait never start together. Returns { done, waited, timedOut }: done removes the note.
 * A problem with the notes never fails the run.
 */
export function startTestRun(dir, change, { wait = false, limitMs = 36e5, pollMs = 5000, onWait = () => {} } = {}) {
  const out = { done: () => {}, waited: false, timedOut: false };
  try {
    const folder = runsDir(dir);
    if (!folder) return out;
    // Only files whose process is gone, or older than a day (its number is in use again). A live run's note is never removed.
    let old = [];
    const aged = n => { try { return Date.now() - Date.parse(JSON.parse(fs.readFileSync(path.join(folder, n), 'utf8')).since) >= DAY; } catch { return false; } };
    try { old = fs.readdirSync(folder).filter(n => /^\d+\.json(\.tmp)?$/.test(n) && (!alive(parseInt(n, 10)) || aged(n))); } catch { /* no folder yet */ }
    for (const n of old) fs.rmSync(path.join(folder, n), { force: true });
    if (wait) {
      const from = Date.now();
      out.done = write(folder, change, dir, 'waiting', from);
      const first = r => Date.parse(r.since) < from || (Date.parse(r.since) === from && r.pid < process.pid);
      const ahead = () => notes(folder).map(n => n.run).filter(r => r && r.pid !== process.pid && (r.state === 'running' || (r.state === 'waiting' && first(r))));
      for (;;) {
        let list = ahead();
        if (!list.length) {
          // Look once more after saying it runs. Two that started at the same moment both step back, and then the earlier one goes first.
          write(folder, change, dir, 'running');
          list = testRuns(dir);
          if (!list.length) return out;
          write(folder, change, dir, 'waiting', from);
        }
        if (!out.waited) onWait(list);
        out.waited = true;
        if (Date.now() - from >= limitMs) { out.timedOut = true; break; }
        pause(pollMs);
      }
    }
    out.done = write(folder, change, dir, 'running');
  } catch { /* no note: the run goes on */ }
  return out;
}
