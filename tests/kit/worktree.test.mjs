import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { add, setup, remove, worktrees } from '../../plugins/kit/scripts/worktree.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
const git = (d, ...a) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.autocrlf=false', ...a], { cwd: d, encoding: 'utf8' }); if (r.status !== 0) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); return r.stdout.trim(); };
const exists = p => { try { fs.lstatSync(p); return true; } catch { return false; } };
const isLink = p => { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } };
const ok = () => ({ ok: true, error: null });

/** A repo on main with package.json, a lockfile, ignored node_modules (with a marker) and an ignored .env.local. */
function repo({ pkg = { name: 'app' }, lock = true } = {}) {
  const d = tmpDir('kit-wt-');
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'core.autocrlf', 'false');
  w(d, '.gitignore', 'node_modules/\n.next/\n.env.local\n.env.test.local\n');
  if (pkg) w(d, 'package.json', JSON.stringify(pkg));
  if (lock) w(d, 'package-lock.json', '{"lockfileVersion":3}\n');
  w(d, '.env.example', 'KEY=\n');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'init');
  w(d, 'node_modules/marker', 'keep me');
  w(d, '.env.local', 'KEY=secret\n');
  w(d, '.env.test.local', 'KEY=test\n');
  return d;
}
const wtOf = (d, change = 'add-x') => path.join(d, '.claude', 'worktrees', change);

test('worktrees: New worktree for a change: linked node_modules, env files, review folder, full path', () => {
  const d = repo();
  const calls = [];
  const r = add({ dir: d, change: 'add-x', run: (...a) => { calls.push(a); return ok(); } });
  assert.equal(r.ok, true, r.error);
  const wt = wtOf(d);
  assert.equal(r.path, wt.split(path.sep).join('/'));
  assert.equal(r.branch, 'wt/add-x');
  assert.equal(isLink(path.join(wt, 'node_modules')), true);
  assert.equal(fs.readFileSync(path.join(wt, 'node_modules', 'marker'), 'utf8'), 'keep me');
  assert.equal(calls.length, 0, 'nothing installed, no typegen');
  assert.equal(fs.readFileSync(path.join(wt, '.env.local'), 'utf8'), 'KEY=secret\n');
  assert.equal(exists(path.join(wt, '.env.test.local')), true);
  assert.doesNotMatch(JSON.stringify(r), /secret/, 'env contents never in the output');
  // Diff saved in the worktree: nothing new for git.
  w(wt, '.kit-tmp/kit-review.diff', 'diff');
  assert.equal(git(wt, 'status', '--porcelain', '--untracked-files=all'), '');
});

test('worktrees: Env file already in the worktree is not overwritten; Tracked env file is not copied', () => {
  const d = repo();
  git(d, 'worktree', 'add', '-q', wtOf(d), '-b', 'wt/add-x');
  w(wtOf(d), '.env.local', 'MINE=1\n');
  const r = setup({ dir: wtOf(d), run: ok });
  assert.equal(fs.readFileSync(path.join(wtOf(d), '.env.local'), 'utf8'), 'MINE=1\n');
  const env = r.steps.find(s => s.step === 'env files');
  assert.equal(env.note, '.env.test.local');
});

test('worktrees: Lockfile changed: installs with npm ci and creates no link', () => {
  const d = repo();
  git(d, 'worktree', 'add', '-q', wtOf(d), '-b', 'wt/add-x');
  w(wtOf(d), 'package-lock.json', '{"lockfileVersion":3,"changed":true}\n');
  const calls = [];
  const r = setup({ dir: wtOf(d), run: (cmd, args, cwd) => { calls.push([cmd, args.join(' '), cwd]); return ok(); } });
  assert.deepEqual(calls, [['npm', 'ci', path.resolve(wtOf(d))]]);
  assert.equal(r.steps[0].status, 'installed');
  assert.equal(isLink(path.join(wtOf(d), 'node_modules')), false);
});

test('worktrees: Same lockfile with other line endings still links', () => {
  const d = repo();
  git(d, 'worktree', 'add', '-q', wtOf(d), '-b', 'wt/add-x');
  w(wtOf(d), 'package-lock.json', '{"lockfileVersion":3}\r\n');
  const r = setup({ dir: wtOf(d), run: ok });
  assert.equal(r.steps[0].status, 'linked');
});

test('worktrees: Project without package.json skips dependencies and types', () => {
  const d = repo({ pkg: null, lock: false });
  const calls = [];
  const r = add({ dir: d, change: 'add-x', run: (...a) => { calls.push(a); return ok(); } });
  assert.equal(r.ok, true);
  assert.equal(r.steps.find(s => s.step === 'dependencies').status, 'skipped');
  assert.equal(r.steps.find(s => s.step === 'types').status, 'skipped');
  assert.equal(calls.length, 0);
});

test('worktrees: Typegen fails: reported, setup still succeeds', () => {
  const d = repo({ pkg: { dependencies: { next: '16.0.0' } } });
  const r = add({ dir: d, change: 'add-x', run: (cmd, args) => (args.includes('typegen') ? { ok: false, error: 'boom' } : ok()) });
  assert.equal(r.ok, true);
  const t = r.steps.find(s => s.step === 'types');
  assert.equal(t.status, 'failed');
  assert.match(t.note, /boom/);
  assert.equal(r.steps.find(s => s.step === 'review folder').status, 'ready');
});

test('worktrees: setup refuses the main checkout', () => {
  const d = repo();
  assert.match(setup({ dir: d, run: ok }).error, /main checkout/);
});

test('worktrees: Clean worktree with a linked node_modules and a long .next path is removed; main node_modules kept', () => {
  const d = repo();
  add({ dir: d, change: 'add-x', run: ok });
  let deep = path.join(wtOf(d), '.next');
  for (let i = 0; i < 12; i++) deep = path.join(deep, `a-rather-long-folder-name-${i}`);
  fs.mkdirSync(deep, { recursive: true });
  fs.writeFileSync(path.join(deep, 'f.js'), 'x');
  assert.ok(path.join(deep, 'f.js').length > 260);
  const r = remove({ dir: d, change: 'add-x', cwd: d });
  assert.equal(r.ok, true, r.error);
  assert.equal(exists(wtOf(d)), false);
  assert.deepEqual(r.branch, { name: 'wt/add-x', removed: true });
  assert.equal(fs.readFileSync(path.join(d, 'node_modules', 'marker'), 'utf8'), 'keep me');
  assert.equal(worktrees(d).length, 1);
});

test('worktrees: Untracked file: names it and removes nothing', () => {
  const d = repo();
  add({ dir: d, change: 'add-x', run: ok });
  w(wtOf(d), 'notes.md', 'x');
  const r = remove({ dir: d, change: 'add-x', cwd: d });
  assert.equal(r.ok, false);
  assert.match(r.error, /notes\.md/);
  assert.equal(isLink(path.join(wtOf(d), 'node_modules')), true);
  assert.equal(worktrees(d).length, 2);
});

test('worktrees: Session inside the worktree: says ExitWorktree first and removes nothing', () => {
  const d = repo();
  add({ dir: d, change: 'add-x', run: ok });
  const r = remove({ dir: d, change: 'add-x', cwd: path.join(wtOf(d), 'src') });
  assert.match(r.error, /ExitWorktree/);
  assert.equal(exists(wtOf(d)), true);
});

test('worktrees: Branch not merged: folder removed, branch kept with a note', () => {
  const d = repo();
  add({ dir: d, change: 'add-x', run: ok });
  w(wtOf(d), 'feature.txt', 'x');
  git(wtOf(d), 'add', 'feature.txt'); git(wtOf(d), 'commit', '-q', '-m', 'feature');
  const r = remove({ dir: d, change: 'add-x', cwd: d });
  assert.equal(r.ok, true, r.error);
  assert.equal(exists(wtOf(d)), false);
  assert.equal(r.branch.removed, false);
  assert.match(git(d, 'branch'), /wt\/add-x/);
});

test('worktrees: Leftover folder git already dropped: removed, link only, branch deleted', () => {
  const d = repo();
  add({ dir: d, change: 'add-x', run: ok });
  // What git leaves after "Filename too long": out of its list, .git file gone, the rest still there.
  git(d, 'worktree', 'remove', '--force', wtOf(d)); // may succeed here (short paths): rebuild the leftover by hand
  fs.mkdirSync(path.join(wtOf(d), '.next'), { recursive: true });
  w(wtOf(d), 'package.json', '{}');
  if (!exists(path.join(wtOf(d), 'node_modules'))) fs.symlinkSync(path.join(d, 'node_modules'), path.join(wtOf(d), 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
  const r = remove({ dir: d, change: 'add-x', cwd: d });
  assert.equal(r.ok, true, r.error);
  assert.equal(exists(wtOf(d)), false);
  assert.deepEqual(r.branch, { name: 'wt/add-x', removed: true });
  assert.equal(fs.readFileSync(path.join(d, 'node_modules', 'marker'), 'utf8'), 'keep me');
});

test('worktrees: unknown change is refused', () => {
  const d = repo();
  assert.match(remove({ dir: d, change: 'nope', cwd: d }).error, /no worktree found/);
});
