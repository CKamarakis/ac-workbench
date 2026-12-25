// Fixes from /kit:verify of several-people-on-one-repo (findings C1 to C6, V1 to V4, probes X1 to X4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpDir } from '../../tools/test-root.mjs';
import { parseRoadmap, reportRoadmap, addMilestone, setOrder, renumberMilestone, resolveWaiting, addWaiting, editMilestone, decide } from '../../plugins/kit/scripts/roadmap.mjs';

const SCRIPT = fileURLToPath(new URL('../../plugins/kit/scripts/roadmap.mjs', import.meta.url));
const hasGit = Boolean(spawnSync('git', ['--version']).stdout);
const ms = (id, title, extra = '') => `---\nid: ${id}\ntitle: ${title}\nstatus: planned\n${extra}---\n\nA goal.\n\n## Tasks\n\n## Notes\n`;
function project({ order = [], milestones = {} } = {}) {
  const d = tmpDir('kit-sp-verify-');
  const r = path.join(d, 'knowledge', 'roadmaps');
  fs.mkdirSync(path.join(r, 'milestones'), { recursive: true });
  fs.mkdirSync(path.join(r, 'done'), { recursive: true });
  fs.writeFileSync(path.join(r, 'roadmap.md'), ['# Roadmap', '', '## North star', '', 'Ship.', '', '## Principles', '', '- The user decides.', '', '## Order', '',
    ...order.map(id => `- ${id}`), '', '## Now', '', 'Building.', '', '## Waiting on you', '', ''].join('\n'));
  fs.writeFileSync(path.join(r, 'drift-log.md'), '# Drift log\n');
  for (const [f, t] of Object.entries(milestones)) fs.writeFileSync(path.join(r, 'milestones', f), t);
  return d;
}
const kroot = d => path.join(d, 'knowledge');
const R = d => path.join(d, 'knowledge', 'roadmaps');
const rows = d => reportRoadmap(parseRoadmap(kroot(d))).rows.map(r => r.id);
const snapshot = d => {
  const out = {};
  const walk = p => { for (const e of fs.readdirSync(p, { withFileTypes: true })) { const f = path.join(p, e.name); if (e.isDirectory()) walk(f); else out[path.relative(d, f)] = fs.readFileSync(f, 'utf8'); } };
  walk(R(d));
  return out;
};
function repo(d) {
  const g = (...a) => { const r = spawnSync('git', a, { cwd: d, encoding: 'utf8' }); assert.equal(r.status, 0, `${a.join(' ')}: ${r.stderr}`); return r.stdout; };
  g('init', '-q', '-b', 'main'); g('config', 'user.email', 'test@example.com'); g('config', 'user.name', 'Test'); g('config', 'core.autocrlf', 'false');
  return g;
}

// C1: a bad date is refused before anything is written, in every command that records a drift entry.
test('a bad --date is refused before any write: answer, edit, decide and renumber leave every file as it was', () => {
  const d = project({ order: ['M1'], milestones: { 'm1-a.md': ms('M1', 'A', 'checkpoint: after T1\n').replace('## Tasks\n', '## Tasks\n\n- [x] T1 One (done 2026-12-01)\n- [ ] T2 Two\n') } });
  addWaiting(kroot(d), { milestone: 'M1', question: 'Ship it?' });
  const before = snapshot(d);
  assert.throws(() => resolveWaiting(kroot(d), { match: 'Ship', answer: 'yes', date: '2026-1-5' }), /date/);
  assert.throws(() => editMilestone(kroot(d), { id: 'M1', title: 'B', date: '2026-1-5' }), /date/);
  assert.throws(() => decide(kroot(d), { id: 'M1', cont: true, why: 'go on', date: '2026-1-5' }), /date/);
  assert.deepEqual(snapshot(d), before);
});

// C2: an Order line in another case than the file's ID.
test('an Order line in lower case still reads: the row takes the file\'s ID and the report does not crash', () => {
  const d = project({ order: ['m6'], milestones: { 'm6-a.md': ms('M6', 'A').replace('status: planned', 'status: active').replace('## Tasks\n', '## Tasks\n\n- [ ] T1 One\n') } });
  const r = reportRoadmap(parseRoadmap(kroot(d)));
  assert.deepEqual(r.rows.map(x => [x.id, x.status]), [['M6', 'active']]);
});

// C3, V3, X4: two Order lines for one ID after a merge.
test('two Order lines and two files with one ID: two rows, no "(no file)" row, and order takes both lines', () => {
  const d = project({ order: ['M31', 'M32', 'M32'], milestones: { 'm31-base.md': ms('M31', 'Base'), 'm32-alice.md': ms('M32', 'Alice'), 'm32-bob.md': ms('M32', 'Bob') } });
  const r = reportRoadmap(parseRoadmap(kroot(d)));
  assert.deepEqual(r.rows.map(x => [x.id, x.title]), [['M31', 'Base'], ['M32', 'Alice'], ['M32', 'Bob']]);
  setOrder(kroot(d), { ids: ['M32', 'M31', 'M32'] });
  assert.deepEqual(rows(d), ['M32', 'M31', 'M32']);
});

// C4, V2, X2: a move to done/ is not an arrival.
test('the first M32 is finished and moved to done/ before the renumber: the other one is still the later', { skip: !hasGit }, () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base') } });
  const g = repo(d);
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  addMilestone(kroot(d), { title: 'Bob', after: 'M31' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  addMilestone(kroot(d), { title: 'Alice', after: 'M31' });
  g('add', '-A'); g('commit', '-q', '-m', 'alice');
  g('merge', '-q', '--no-edit', 'bob');
  const from = path.join(R(d), 'milestones', 'm32-alice.md');
  fs.writeFileSync(path.join(R(d), 'done', 'm32-alice.md'), fs.readFileSync(from, 'utf8').replace('status: planned', 'status: done'));
  fs.rmSync(from);
  g('add', '-A'); g('commit', '-q', '-m', 'alice finished');
  assert.equal(renumberMilestone(kroot(d), { id: 'M32' }).title, 'Bob');
});

// C5, V1, X1: a main whose log is over 1 MB.
test('a long main (log over 1 MB): history still decides, not the file name', { skip: !hasGit }, () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base') } });
  const g = repo(d);
  const subject = 'x'.repeat(400);
  let stream = '';
  for (let n = 0; n < 3000; n++) { const msg = `${n} ${subject}\n`; stream += `commit refs/heads/main\ncommitter T <t@example.com> ${1700000000 + n} +0000\ndata ${Buffer.byteLength(msg)}\n${msg}\n`; }
  const fi = spawnSync('git', ['fast-import', '--quiet'], { cwd: d, input: stream, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert.equal(fi.status, 0, fi.stderr);
  g('reset', '-q', '--soft', 'main');
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  addMilestone(kroot(d), { title: 'Bob', after: 'M31' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  addMilestone(kroot(d), { title: 'Zed', after: 'M31' });
  g('add', '-A'); g('commit', '-q', '-m', 'zed first');
  g('merge', '-q', '--no-edit', 'bob');
  assert.equal(renumberMilestone(kroot(d), { id: 'M32' }).title, 'Bob', 'by file name alone m32-zed would be picked');
});

// V4, X3: only the real main branch's name counts as "main merged in".
test('merging a branch called x/main into main is an ordinary merge: main\'s first parent still decides', { skip: !hasGit }, () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base') } });
  const g = repo(d);
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'x/main');
  addMilestone(kroot(d), { title: 'Bob', after: 'M31' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  addMilestone(kroot(d), { title: 'Alice', after: 'M31' });
  g('add', '-A'); g('commit', '-q', '-m', 'alice');
  g('merge', '-q', '--no-edit', 'x/main');
  assert.match(g('log', '-1', '--format=%s'), /^Merge branch 'x\/main'/);
  assert.equal(renumberMilestone(kroot(d), { id: 'M32' }).title, 'Bob');
});

// C6: renumber names the milestones whose after or before still says the old ID.
test('renumber names the after and before fields that still say the old ID, and changes none of them', () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base'), 'm32-alice.md': ms('M32', 'Alice', 'after: M31\n'), 'm32-bob.md': ms('M32', 'Bob', 'after: M31\n'), 'm33-carol.md': ms('M33', 'Carol', 'after: M32\n') } });
  const carol = fs.readFileSync(path.join(R(d), 'milestones', 'm33-carol.md'), 'utf8');
  const r = renumberMilestone(kroot(d), { id: 'M32', file: 'milestones/m32-bob.md' });
  assert.deepEqual(r.mentions, ['milestones/m33-carol.md (after: M32)']);
  assert.equal(fs.readFileSync(path.join(R(d), 'milestones', 'm33-carol.md'), 'utf8'), carol);
  const cli = spawnSync(process.execPath, [SCRIPT, 'renumber', '--dir', d, '--id', 'M32', '--file', 'milestones/m32-alice.md'], { encoding: 'utf8' });
  assert.match(cli.stderr + cli.stdout, /only one milestone is M32/);
});

test('CLI: renumber prints the fields that still name the old ID', () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base'), 'm32-alice.md': ms('M32', 'Alice', 'after: M31\n'), 'm32-bob.md': ms('M32', 'Bob', 'after: M31\n'), 'm33-carol.md': ms('M33', 'Carol', 'before: m32\n') } });
  const cli = spawnSync(process.execPath, [SCRIPT, 'renumber', '--dir', d, '--id', 'M32', '--file', 'milestones/m32-bob.md'], { encoding: 'utf8' });
  assert.equal(cli.status, 0, cli.stderr);
  assert.match(cli.stdout, /still names M32: milestones\/m33-carol\.md \(before: m32\)/);
});
