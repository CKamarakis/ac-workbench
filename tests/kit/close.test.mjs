import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { facts, question, summary, lastArchived } from '../../plugins/kit/scripts/close.mjs';
import { runVerify } from '../../plugins/kit/scripts/verify.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
const git = (d, ...a) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: d, encoding: 'utf8' }); if (r.status !== 0) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); return r.stdout.trim(); };
const reg = { project_types: { none: { tests: [{ script: 'test', required: true }], missing_required: 'advisory', advisory: [] } } };
const pass = () => ({ status: 0, out: '' });
const SPEC = '# Spec Delta\n\n## ADDED Requirements\n\n### Requirement: A\nThe app SHALL a.\n\n#### Scenario: s\n- **WHEN** a\n- **THEN** b\n';

/** A git repo on main with an active change `name`, verified (pass by default), committed. */
function repo({ name = 'add-x', verified = true } = {}) {
  const d = tmpDir('kit-close-');
  git(d, 'init', '-q', '-b', 'main');
  w(d, 'package.json', '{"scripts":{"test":"node -e 0"}}');
  w(d, '.claude/kit.json', '{"project_type":"none"}\n');
  addChange(d, name, verified);
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'init');
  return d;
}
function addChange(d, name, verified = true) {
  const rel = `openspec/changes/${name}`;
  for (const f of ['proposal.md', 'design.md']) w(d, `${rel}/${f}`, `# ${f}\n`);
  w(d, `${rel}/tasks.md`, '# Tasks\n- [x] 1.1 a\n');
  w(d, `${rel}/.openspec.yaml`, 'schema: spec-driven\n');
  w(d, `${rel}/specs/api/spec.md`, SPEC);
  runVerify({ dir: d, change: name, registry: reg, run: verified ? pass : () => ({ status: 1, out: 'boom' }) });
}
/** Moves the change into the archive the way openspec archive does (uncommitted). */
function archive(d, name, date = '2026-12-06') {
  fs.mkdirSync(path.join(d, 'openspec/changes/archive'), { recursive: true });
  fs.renameSync(path.join(d, `openspec/changes/${name}`), path.join(d, `openspec/changes/archive/${date}-${name}`));
  w(d, 'openspec/specs/api/spec.md', '# api Specification\n');
}
/** A bare remote `origin` with main pushed and tracked. */
function remote(d) {
  const r = tmpDir('kit-close-remote-');
  git(r, 'init', '-q', '--bare', '-b', 'main');
  git(d, 'remote', 'add', 'origin', r);
  git(d, 'push', '-q', '-u', 'origin', 'main');
  return r;
}

test('change-close: Change not archived yet - close says so and stops', () => {
  const d = repo();
  const f = facts({ dir: d, change: 'add-x' });
  assert.equal(f.archived, false);
  assert.equal(f.stop, "add-x isn't archived yet: run /openspec-archive-change first");
});

test('change-close: Last archived change by default - the newest archive is picked and named', () => {
  const d = repo();
  archive(d, 'add-x', '2026-12-05');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'archive add-x');
  addChange(d, 'add-y');
  archive(d, 'add-y', '2026-12-06');
  assert.equal(lastArchived(d), '2026-12-06-add-y');
  const f = facts({ dir: d });
  assert.equal(f.change, 'add-y');
  assert.equal(f.named, false);
  assert.equal(f.verify, 'pass');
});

test('change-close: Nothing to merge - archived on the current branch, the question names only the push', () => {
  const d = repo();
  remote(d);
  archive(d, 'add-x');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'archive add-x');
  const f = facts({ dir: d, change: 'add-x' });
  assert.equal(f.worktree, null);
  assert.equal(f.merge, null);
  assert.deepEqual(f.left, ['push']);
  assert.equal(question(f), 'Push main to origin?');
});

test('change-close: Target named in the prompt - the request wins over close.push_to', () => {
  const d = repo();
  remote(d);
  w(d, '.claude/kit.json', '{"project_type":"none","close":{"push_to":"main"}}\n');
  git(d, 'branch', 'dev');
  archive(d, 'add-x');
  const named = facts({ dir: d, change: 'add-x', pushTo: 'dev' });
  assert.equal(named.push.target, 'dev');
  assert.equal(named.push.source, 'request');
  assert.equal(named.push.ahead, null); // dev isn't on the remote yet
  assert.match(question(named), /push dev to origin/i);
  const configured = facts({ dir: d, change: 'add-x' });
  assert.equal(configured.push.target, 'main');
  assert.equal(configured.push.source, 'kit.json');
});

test('change-close: No remote - nothing to push, and the summary says why', () => {
  const d = repo();
  archive(d, 'add-x');
  const f = facts({ dir: d, change: 'add-x' });
  assert.equal(f.push.reason, 'no remote');
  assert.ok(!f.left.includes('push'));
  assert.ok(summary({ dir: d, change: 'add-x' }).includes('- Push: not pushed (no remote)'));
});

test('change-close: Other uncommitted files - left out of the close and named', () => {
  const d = repo();
  w(d, 'src/app.ts', 'export {};\n');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'app');
  w(d, 'src/app.ts', 'export const a = 1;\n');
  archive(d, 'add-x');
  const f = facts({ dir: d, change: 'add-x' });
  assert.deepEqual(f.uncommitted.other, ['src/app.ts']);
  assert.ok(f.uncommitted.own.some(p => p.startsWith('openspec/changes/archive/2026-12-06-add-x/')));
  assert.ok(f.uncommitted.own.includes('openspec/specs/api/spec.md'));
  assert.ok(f.left.includes('commit'));
});

/** A repo whose change add-x is archived and committed in the worktree .claude/worktrees/add-x on wt/add-x. */
function worktreeRepo() {
  const d = repo();
  git(d, 'worktree', 'add', '-q', '.claude/worktrees/add-x', '-b', 'wt/add-x');
  const wt = path.join(d, '.claude/worktrees/add-x');
  archive(wt, 'add-x');
  git(wt, 'add', '-A'); git(wt, 'commit', '-q', '-m', 'archive add-x');
  return { d, wt };
}

test('change-close: Base branch moved on - no merge or worktree removal offered, merge main in first', () => {
  const { d, wt } = worktreeRepo();
  w(d, 'other.md', 'x\n');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'main moves on');
  const f = facts({ dir: wt, change: 'add-x' });
  assert.equal(f.inWorktree, true);
  assert.deepEqual(f.merge, { from: 'wt/add-x', into: 'main', merged: false, ff: false });
  assert.ok(f.blocked.some(b => b.includes('merge main into wt/add-x first')));
  assert.equal(question(f), null); // no remote, and merge and removal can't run
});

test('change-close: Steps in a fixed order - a worktree that can fast-forward asks merge, then removal', () => {
  const { wt } = worktreeRepo();
  const f = facts({ dir: wt, change: 'add-x' });
  assert.equal(f.merge.ff, true);
  assert.deepEqual(f.left, ['merge', 'worktree']);
  assert.equal(question(f), 'Merge wt/add-x into main, remove the worktree?');
});

test('change-close: Close run again - only what is left is offered', () => {
  const d = repo();
  remote(d);
  archive(d, 'add-x');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'archive add-x');
  // First close: committed, push declined. Second close: only the push is left.
  const again = facts({ dir: d, change: 'add-x' });
  assert.deepEqual(again.left, ['push']);
  git(d, 'push', '-q');
  const done = facts({ dir: d, change: 'add-x' });
  assert.deepEqual(done.left, []);
  assert.equal(question(done), null);
});

test('change-close: Summary after a full close - commit, roadmap, docs page, report, merge, push and worktree', () => {
  const { d, wt } = worktreeRepo();
  remote(d);
  w(wt, 'knowledge/docs/index.html', '<html></html>\n');
  w(wt, 'openspec/changes/archive/2026-12-06-add-x/report.md', '---\nchange: add-x\n---\n');
  git(wt, 'add', '-A'); git(wt, 'commit', '-q', '-m', 'Close add-x: docs page and report');
  // What the skill does after the yes: merge back from the main checkout, push, remove the worktree.
  git(d, 'merge', '-q', '--ff-only', 'wt/add-x');
  git(d, 'push', '-q');
  git(d, 'worktree', 'remove', '.claude/worktrees/add-x');
  git(d, 'branch', '-d', 'wt/add-x');
  const s = summary({ dir: d, change: 'add-x', roadmap: 'M5 T3', docs: true });
  assert.equal(s[0], 'Closed add-x.');
  assert.match(s[1], /^- Commit: [0-9a-f]+ Close add-x: docs page and report$/);
  assert.ok(s.includes('- Roadmap: ticked M5 T3'));
  assert.ok(s.includes('- Docs page: rebuilt (knowledge/docs/index.html)'));
  assert.ok(s.includes('- Report: kept (openspec/changes/archive/2026-12-06-add-x/report.md)'));
  assert.ok(s.includes('- Push: main is on origin'));
  assert.ok(s.includes('- Worktree: none left'));
  assert.equal(s.at(-1), 'Next: /kit:next');
});

test('change-close: a verify that did not pass asks nothing outward', () => {
  const d = repo({ verified: false });
  remote(d);
  archive(d, 'add-x');
  const f = facts({ dir: d, change: 'add-x' });
  assert.equal(f.verify, 'fail');
  assert.ok(f.blocked[0].startsWith('verify is fail'));
  assert.equal(question(f), null);
});
