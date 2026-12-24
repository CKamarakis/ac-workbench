// several-people-on-one-repo group 4 (spec project-status "Heads-up when the roadmap changed on main"; design D5):
// what changed in the roadmap on main since the branch started, from git only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { tmpDir } from '../../tools/test-root.mjs';
import { headsUp, orderMoves } from '../../plugins/kit/scripts/heads-up.mjs';
import { format as nextFormat } from '../../plugins/kit/scripts/next.mjs';
import { projectStatus, format as statusFormat } from '../../plugins/kit/scripts/status.mjs';
import { addMilestone, addDrift, setOrder } from '../../plugins/kit/scripts/roadmap.mjs';

const hasGit = Boolean(spawnSync('git', ['--version']).stdout);
const ms = (id, title) => `---\nid: ${id}\ntitle: ${title}\nstatus: planned\n---\n\nA goal.\n\n## Tasks\n\n## Notes\n`;

/** A repo on main with milestones M4 to M8 in order, and a branch "alice" started from it. */
function repo() {
  const d = tmpDir('kit-heads-up-');
  const r = path.join(d, 'knowledge', 'roadmaps');
  fs.mkdirSync(path.join(r, 'milestones'), { recursive: true });
  fs.mkdirSync(path.join(r, 'done'), { recursive: true });
  const ids = ['M4', 'M5', 'M6', 'M7', 'M8'];
  fs.writeFileSync(path.join(r, 'roadmap.md'), ['# Roadmap', '', '## North star', '', 'Ship.', '', '## Principles', '', '- x', '', '## Order', '', ...ids.map(i => `- ${i}`), '', '## Now', '', 'Building.', '', '## Waiting on you', '', ''].join('\n'));
  fs.writeFileSync(path.join(r, 'drift-log.md'), '# Drift log\n\n| Date | What changed | Why | On-plan alternative | Impact | Decided by |\n|---|---|---|---|---|---|\n');
  for (const i of ids) fs.writeFileSync(path.join(r, 'milestones', `${i.toLowerCase()}-x.md`), ms(i, `Title ${i}`));
  const g = (...a) => { const x = spawnSync('git', a, { cwd: d, encoding: 'utf8' }); assert.equal(x.status, 0, `${a.join(' ')}: ${x.stderr}`); return x.stdout.trim(); };
  g('init', '-q', '-b', 'main'); g('config', 'user.email', 'test@example.com'); g('config', 'user.name', 'Test'); g('config', 'core.autocrlf', 'false');
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'alice');
  return { d, g, k: path.join(d, 'knowledge'), m: id => path.join(r, 'milestones', `${id.toLowerCase()}-x.md`) };
}
/** Commits on main, then back to alice. */
function onMain({ g }, fn) {
  g('checkout', '-q', 'main');
  fn();
  g('add', '-A'); g('commit', '-q', '-m', 'main change');
  g('checkout', '-q', 'alice');
}
const touch = (f, text = '\nMore.\n') => fs.appendFileSync(f, text);

test('orderMoves names what moved, not everything that shifted', () => {
  assert.deepEqual(orderMoves(['M7', 'M6'], ['M6', 'M7']), ['M6 moved before M7']);
  assert.deepEqual(orderMoves(['M4', 'M5', 'M6', 'M7'], ['M4', 'M6', 'M7', 'M5']), ['M5 moved to the end']);
  assert.deepEqual(orderMoves(['M4', 'M5'], ['M4', 'M5', 'M9']), []);
});

test('order changed on main: one line naming the move', { skip: !hasGit }, () => {
  const t = repo();
  onMain(t, () => setOrder(t.k, { ids: ['M4', 'M5', 'M7', 'M6', 'M8'] }));
  const h = headsUp(t.d);
  assert.deepEqual(h.lines, ['Since you branched, main changed the roadmap: M7 moved before M6']);
  assert.equal(h.fetch, null, 'a local main needs no fetch');
});

test('milestone files changed and added, a new drift entry; the track comes first', { skip: !hasGit }, () => {
  const t = repo();
  onMain(t, () => { touch(t.m('M4')); touch(t.m('M7')); });
  let h = headsUp(t.d, { track: 'M7' });
  assert.deepEqual(h.lines, ['Since you branched, main changed the roadmap: M7 Title M7 changed', 'Since you branched, main changed the roadmap: M4 Title M4 changed']);
  const u = repo();
  onMain(u, () => { addMilestone(u.k, { title: 'Pricing' }); addDrift(u.k, { date: '2026-12-20', what: 'Dropped the beta', why: 'w' }); });
  h = headsUp(u.d);
  assert.ok(h.lines.includes('Since you branched, main changed the roadmap: M9 Pricing added'), h.lines.join('\n'));
  assert.ok(h.lines.includes('Since you branched, main changed the roadmap: new drift entry 2026-12-20: Dropped the beta'), h.lines.join('\n'));
});

test('more than 3 changes: 3 lines, the last ending with "and 2 more"', { skip: !hasGit }, () => {
  const t = repo();
  onMain(t, () => { for (const i of ['M4', 'M5', 'M6', 'M7', 'M8']) touch(t.m(i)); });
  const h = headsUp(t.d);
  assert.equal(h.lines.length, 3);
  assert.match(h.lines[2], /, and 2 more$/);
});

test('nothing changed, on main, merged main in, or no main: no heads-up', { skip: !hasGit }, () => {
  const t = repo();
  assert.deepEqual(headsUp(t.d).lines, [], 'nothing changed');
  onMain(t, () => touch(t.m('M5')));
  assert.equal(headsUp(t.d).lines.length, 1);
  t.g('checkout', '-q', 'main');
  assert.deepEqual(headsUp(t.d).lines, [], 'on main itself');
  t.g('checkout', '-q', 'alice');
  t.g('merge', '-q', '--no-edit', 'main');
  assert.deepEqual(headsUp(t.d).lines, [], 'branch updated');
  t.g('branch', '-m', 'main', 'trunk');
  assert.deepEqual(headsUp(t.d), { lines: [], fetch: null, main: null }, 'no main or master');
  const plain = tmpDir('kit-heads-up-nogit-');
  assert.deepEqual(headsUp(plain).lines, [], 'not a repo');
});

test('fetch hint: main is a remote branch and the last fetch is over a day old, or never; nothing is fetched', { skip: !hasGit }, () => {
  const t = repo();
  t.g('update-ref', 'refs/remotes/origin/main', t.g('rev-parse', 'main'));
  t.g('branch', '-m', 'main', 'old-main');
  let h = headsUp(t.d, { now: Date.now() });
  assert.equal(h.main, 'origin/main');
  assert.match(h.fetch, /origin\/main may be out of date: git fetch hasn't run in this copy yet\. Run git fetch to see the latest\./);
  const fh = path.join(t.d, '.git', 'FETCH_HEAD');
  fs.writeFileSync(fh, '');
  assert.equal(headsUp(t.d).fetch, null, 'fetched just now');
  const old = (Date.now() - 3 * 86400000) / 1000;
  fs.utimesSync(fh, old, old);
  assert.match(headsUp(t.d).fetch, /may be out of date: no fetch for over a day\./);
  assert.equal(fs.statSync(fh).mtimeMs < Date.now() - 86400000, true, 'nothing fetched');
});

test('next and status print the heads-up and the fetch hint', () => {
  const s = { use: '/kit:next', reason: 'r', phase: 'p', headsUp: ['Since you branched, main changed the roadmap: M6 moved before M7'], fetchHint: 'origin/main may be out of date' };
  assert.match(nextFormat(s), /\n {2}main: {2}Since you branched, main changed the roadmap: M6 moved before M7\n {2}main: {2}origin\/main may be out of date/);
  const d = tmpDir('kit-heads-up-status-');
  const st = projectStatus(d, { git: null, openspec: false });
  assert.deepEqual(st.headsUp, { lines: [], fetch: null, main: null });
  st.headsUp = { lines: ['Since you branched, main changed the roadmap: M4 Title changed'], fetch: null, main: 'main' };
  assert.match(statusFormat(st), /\nMain {6}Since you branched, main changed the roadmap: M4 Title changed\n/);
});

// ---------- group 4 review probes ----------

test('an Order with an ID added or taken out, and no move: "the order changed"', { skip: !hasGit }, () => {
  const t = repo();
  onMain(t, () => { const f = path.join(t.k, 'roadmaps', 'roadmap.md'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('- M8\n', '')); });
  assert.ok(headsUp(t.d).lines.includes('Since you branched, main changed the roadmap: the order changed'), headsUp(t.d).lines.join('\n'));
});

test('a milestone moved to done/ is "changed"; a deleted one plus a similar new one stay two lines', { skip: !hasGit }, () => {
  const t = repo();
  onMain(t, () => {
    fs.renameSync(t.m('M4'), path.join(t.k, 'roadmaps', 'done', 'm4-x.md'));
    fs.rmSync(t.m('M5'));
    fs.writeFileSync(path.join(t.k, 'roadmaps', 'milestones', 'm9-x.md'), ms('M9', 'Title M5'));
  });
  const l = headsUp(t.d).lines.map(x => x.replace(/^Since you branched, main changed the roadmap: /, '').replace(/, and \d+ more$/, ''));
  assert.deepEqual(l, ['M4 Title M4 changed', 'M5 Title M5 removed', 'M9 Title M5 added']);
});

test('a file name with non-ASCII letters is still read', { skip: !hasGit }, () => {
  const t = repo();
  onMain(t, () => fs.writeFileSync(path.join(t.k, 'roadmaps', 'milestones', 'm9-café.md'), ms('M9', 'Café')));
  assert.deepEqual(headsUp(t.d).lines, ['Since you branched, main changed the roadmap: M9 Café added']);
});

test('the only active milestone counts as the track for the heads-up: it comes first in status', { skip: !hasGit }, () => {
  const t = repo();
  fs.writeFileSync(t.m('M8'), ms('M8', 'Title M8').replace('status: planned', 'status: active').replace('## Tasks\n', '## Tasks\n\n- [ ] T1 x\n'));
  t.g('commit', '-q', '-am', 'alice works on M8');
  onMain(t, () => { for (const i of ['M4', 'M5', 'M6', 'M7', 'M8']) touch(t.m(i)); });
  const s = projectStatus(t.d, { git: 'git', openspec: false });
  assert.match(s.headsUp.lines[0], /M8 Title M8 changed$/, s.headsUp.lines.join('\n'));
});
