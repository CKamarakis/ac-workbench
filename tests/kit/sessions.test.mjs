// other-builds (issue #7): what the other checkouts build, wait for and test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpDir } from '../../tools/test-root.mjs';
import { waitsFor, others, waitLines, waiters, testRuns, startTestRun, waitForOthers } from '../../plugins/kit/scripts/sessions.mjs';
import { projectStatus, format as statusFormat } from '../../plugins/kit/scripts/status.mjs';
import { format as nextFormat } from '../../plugins/kit/scripts/next.mjs';
import { summary } from '../../plugins/kit/scripts/close.mjs';
import { runVerify } from '../../plugins/kit/scripts/verify.mjs';

const script = n => fileURLToPath(new URL(`../../plugins/kit/scripts/${n}`, import.meta.url));
const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
const g = (d, ...a) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: d, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const node = (...a) => spawnSync(process.execPath, a, { encoding: 'utf8' });
const change = (d, name, { waits, done = 0, total = 3 } = {}) => {
  w(d, `openspec/changes/${name}/proposal.md`, `## Why\n\nx\n${waits ? `\nWaits for: ${waits}\n` : ''}`);
  w(d, `openspec/changes/${name}/tasks.md`, Array.from({ length: total }, (_, i) => `- [${i < done ? 'x' : ' '}] 1.${i + 1} t\n`).join(''));
};
const commit = d => { g(d, 'add', '-A'); g(d, 'commit', '-q', '-m', 'x'); };
/** main with add-a and add-b planned (add-b waits for add-a), each built in its own worktree. */
function two() {
  const d = tmpDir('kit-sessions-');
  g(d, 'init', '-q', '-b', 'main');
  w(d, '.claude/kit.json', '{"project_type":"none"}\n'); w(d, 'package.json', '{"scripts":{"test":"x"}}');
  change(d, 'add-a'); change(d, 'add-b', { waits: 'add-a' });
  commit(d);
  for (const n of ['add-a', 'add-b']) g(d, 'worktree', 'add', '-q', `.claude/worktrees/${n}`, '-b', `wt/${n}`);
  const a = path.join(d, '.claude/worktrees/add-a'), b = path.join(d, '.claude/worktrees/add-b');
  change(a, 'add-a', { done: 2 });
  return { d, a, b };
}
const archive = (d, name) => { fs.mkdirSync(path.join(d, 'openspec/changes/archive'), { recursive: true }); fs.renameSync(path.join(d, `openspec/changes/${name}`), path.join(d, `openspec/changes/archive/2026-12-30-${name}`)); };
const note = (d, pid, extra = {}) => w(d, `.git/kit-tests/${pid}.json`, JSON.stringify({ pid, change: 'add-a', dir: '/x', state: 'running', since: new Date().toISOString(), ...extra }));
const sleeper = ms => spawn(process.execPath, ['-e', `setTimeout(() => {}, ${ms})`]);

test('waitsFor: names from the line, in any common spelling; anything that is no change name is dropped', () => {
  assert.deepEqual(waitsFor('x\n\nWaits for: add-a, `add-b` and add-c\n'), ['add-a', 'add-b', 'add-c']);
  assert.deepEqual(waitsFor('- **Waits for:** add-a.\n'), ['add-a']);
  assert.deepEqual(waitsFor('Waits for: $(rm x), ../y, add-a, add-a\n'), ['add-a']);
  assert.deepEqual(waitsFor('It waits for: nothing in a sentence\n'), []);
  assert.deepEqual(waitsFor(null), []);
});

test('project-status: Two builds in worktrees - each with its folder, tasks done and what it waits for', () => {
  const { d, a } = two();
  const o = others(d);
  assert.deepEqual(o.builds.map(b => [b.change, b.done, b.total, b.state]), [['add-a', 2, 3, 'open'], ['add-b', 0, 3, 'open']]);
  assert.equal(o.builds[0].folder, '.claude/worktrees/add-a');
  assert.deepEqual(others(a).builds.map(b => b.change), ['add-b'], 'from inside add-a: only the other one');
  const text = statusFormat(projectStatus(d));
  assert.match(text, /Other builds\n {2}add-a \| \.claude\/worktrees\/add-a \| 2 of 3 tasks done\n {2}add-b \| \.claude\/worktrees\/add-b \| 0 of 3 tasks done \| waits for add-a, which isn't merged yet/);
});

test('project-status: a build in a worktree of another name, in the main checkout, and one archived but not merged', () => {
  const { d, a, b } = two();
  change(b, 'add-c', { done: 1 });
  change(d, 'add-d', { done: 1 });
  archive(a, 'add-a');
  const o = others(b);
  assert.deepEqual(o.builds.map(x => [x.change, x.state, x.folder]), [['add-a', 'archived', '.claude/worktrees/add-a'], ['add-d', 'open', 'the main checkout']]);
  assert.ok(others(d).builds.some(x => x.change === 'add-c'), 'add-c is only in the worktree of add-b');
  assert.match(statusFormat(projectStatus(d)), /add-a \| \.claude\/worktrees\/add-a \| archived there, not merged yet/);
});

test('project-status: One session - nothing new in status', () => {
  const d = tmpDir('kit-sessions-');
  g(d, 'init', '-q', '-b', 'main'); change(d, 'add-a', { done: 1 }); commit(d);
  assert.deepEqual(others(d), { builds: [], testing: [], waits: [] });
  assert.doesNotMatch(statusFormat(projectStatus(d)), /Other builds/);
  const plain = tmpDir('kit-sessions-'); change(plain, 'add-a');
  assert.deepEqual(others(plain).builds, [], 'no git: nothing, and no error');
});

test('skill-routing: Not merged yet, Merged now, Unknown name - one line each, never a stop', () => {
  const { d, a, b } = two();
  assert.deepEqual(waitLines(b, 'add-b'), ["add-b waits for add-a, which isn't merged yet"]);
  archive(a, 'add-a'); commit(a);
  assert.deepEqual(waitLines(b, 'add-b'), ["add-b waits for add-a, which isn't merged yet"], 'archived in its worktree only');
  g(d, 'merge', '-q', '--ff-only', 'wt/add-a');
  assert.deepEqual(waitLines(b, 'add-b'), ['add-a, which add-b waited for, is merged now. Bring main into this branch to build on it']);
  assert.deepEqual(waitLines(d, 'add-b'), ['add-a, which add-b waited for, is merged now']);
  change(d, 'add-a');
  assert.deepEqual(waitLines(d, 'add-b'), ["add-b waits for add-a, which isn't merged yet"], 'planned again under the same name');
  change(b, 'add-b', { waits: 'ad-a' });
  assert.deepEqual(waitLines(b, 'add-b'), ['add-b waits for ad-a, but no change with that name was found']);
  assert.deepEqual(waitLines(b, 'add-a'), []);
  assert.match(nextFormat({ use: 'x', reason: 'y', phase: 'build', waits: ['add-b waits for add-a'] }), /^ {2}waits: add-b waits for add-a$/m);
});

test('skill-routing: Not merged yet - next prints the usual step and the line', () => {
  const { b } = two();
  const r = node(script('next.mjs'), '--dir', b, '--change', 'add-b');
  assert.match(r.stdout, /^Next: /);
  assert.match(r.stdout, /waits: add-b waits for add-a, which isn't merged yet/);
});

test('change-close: One change was waiting, Not merged - named only once the change is in main', () => {
  const { d, a } = two();
  archive(a, 'add-a'); commit(a);
  assert.deepEqual(waiters(d, 'add-a').map(x => [x.change, x.folder]), [['add-b', '.claude/worktrees/add-b']]);
  assert.ok(!summary({ dir: a, change: 'add-a' }).some(l => /waiting/i.test(l)), 'not merged');
  g(d, 'merge', '-q', '--ff-only', 'wt/add-a');
  assert.ok(summary({ dir: d, change: 'add-a' }).includes('- Was waiting for this: add-b (.claude/worktrees/add-b). It can go on now'));
});

test('quality-gates: Second verify - a run is seen from every worktree while its tests run, and gone after it', () => {
  const { d, a, b } = two();
  const reg = { project_types: { none: { tests: [{ script: 'test', required: true }], missing_required: 'advisory', advisory: [] } } };
  let during = null;
  runVerify({ dir: a, change: 'add-a', registry: reg, run: () => { during = testRuns(b, { self: true }); return { status: 0, out: '' }; } });
  assert.deepEqual(during.map(r => [r.change, r.state]), [['add-a', 'running']]);
  assert.deepEqual(testRuns(d, { self: true }), []);
  assert.throws(() => runVerify({ dir: b, change: 'add-b', registry: reg, run: () => { throw new Error('killed'); } }), /killed/);
  assert.deepEqual(testRuns(d, { self: true }), [], 'also gone after an error');
});

test('quality-gates: Second verify - verify others names it, and status shows who is testing', () => {
  const { d, b } = two();
  const p = sleeper(60000);
  try {
    note(d, p.pid);
    assert.match(node(script('verify.mjs'), 'others', '--dir', b).stdout, /^another verify run is going: add-a in \/x, since \d\d:\d\d/);
    assert.match(statusFormat(projectStatus(d)), /testing now: add-a in \/x, since \d\d:\d\d/);
  } finally { p.kill(); }
});

test('quality-gates: Crashed run, project-status: Stopped test run - a dead process, an old or a broken note never counts', () => {
  const { d, b } = two();
  note(d, spawnSync(process.execPath, ['-e', '0']).pid);
  const p = sleeper(60000);
  try {
    note(d, p.pid, { since: new Date(Date.now() - 2 * 864e5).toISOString() });
    w(d, '.git/kit-tests/7.json', '{oops');
    assert.deepEqual(testRuns(b), []);
    assert.equal(waitForOthers(b, { pollMs: 10 }).waited, false);
    assert.match(node(script('verify.mjs'), 'others', '--dir', b).stdout, /^no other verify run is going/);
    startTestRun(b, 'add-b')();
    assert.deepEqual(fs.readdirSync(path.join(d, '.git/kit-tests')), [], 'a new run clears the old notes');
  } finally { p.kill(); }
});

test('quality-gates: Waiting - starts when the other run ends, after an earlier waiter, and at the time limit', () => {
  const { d, b } = two();
  const short = sleeper(700);
  note(d, short.pid);
  const r = waitForOthers(b, { change: 'add-b', pollMs: 50, limitMs: 20000 });
  assert.deepEqual([r.waited, r.timedOut], [true, false]);
  const p = sleeper(60000);
  try {
    note(d, p.pid, { state: 'waiting', since: new Date(Date.now() - 1000).toISOString() });
    assert.equal(waitForOthers(b, { change: 'add-b', pollMs: 20, limitMs: 150 }).timedOut, true, 'an earlier waiter goes first');
    note(d, p.pid, { state: 'waiting', since: new Date(Date.now() + 60000).toISOString() });
    assert.equal(waitForOthers(b, { change: 'add-b', pollMs: 20, limitMs: 5000 }).waited, false, 'a later waiter does not hold it up');
    assert.deepEqual(testRuns(b, { self: true }).map(x => x.pid), [], 'a waiter is not a test run');
  } finally { p.kill(); }
});
