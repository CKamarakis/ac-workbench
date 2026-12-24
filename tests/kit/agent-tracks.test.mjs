// Agent tracks (change agent-tracks): session track, next and status for a track, off-track notes, Now per milestone,
// drift log merge=union.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { tmpDir } from '../../tools/test-root.mjs';
import {
  parseRoadmap, reportRoadmap, formatReport, resolveTrack, trackCmd, addNote, setMilestoneNow, addDrift, newRoadmap, UNION_LINE,
} from '../../plugins/kit/scripts/roadmap.mjs';
import { suggest, format } from '../../plugins/kit/scripts/next.mjs';
import { projectStatus } from '../../plugins/kit/scripts/status.mjs';
import { laneMap } from '../../plugins/kit/scripts/lanes.mjs';

const map = laneMap({
  phases: ['brainstorm', 'artifacts', 'plan', 'build', 'verify', 'close', 'status', 'roadmap'],
  tools: [
    { name: 'openspec', status: 'adopted', phases: ['brainstorm', 'artifacts', 'plan', 'build', 'verify', 'close'],
      skills: { brainstorm: '/openspec-explore', artifacts: '/openspec-propose', plan: '/openspec-continue-change', build: '/openspec-apply-change', verify: 'openspec validate --strict', close: '/openspec-archive-change' } },
    { name: 'kit-status', status: 'adopted', phases: ['status', 'roadmap'], skills: { status: '/kit:status', roadmap: '/kit:roadmap' } },
  ],
});

const ms = (id, title, status, tasks, { changes, branches, notes } = {}) =>
  `---\nid: ${id}\ntitle: ${title}\nstatus: ${status}\n${changes ? `changes:\n${changes.map(c => `  - ${c}`).join('\n')}\n` : ''}${branches ? `branches:\n${branches.map(c => `  - ${c}`).join('\n')}\n` : ''}---\n\nA goal.\n\n## Tasks\n\n${tasks.join('\n')}\n${notes ? `\n## Notes\n\n${notes.join('\n')}\n` : ''}`;

function project(milestones, order) {
  const d = tmpDir('kit-agent-tracks-');
  const r = path.join(d, 'knowledge', 'roadmaps');
  fs.mkdirSync(path.join(r, 'milestones'), { recursive: true });
  fs.mkdirSync(path.join(r, 'done'), { recursive: true });
  fs.writeFileSync(path.join(r, 'roadmap.md'), ['# Roadmap', '', '## North star', '', 'Ship.', '', '## Principles', '', '- The user decides.', '', '## Order', '',
    ...order.map(id => `- ${id}`), '', '## Now', '', 'Building.', '', '## Waiting on you', '', ''].join('\n'));
  fs.writeFileSync(path.join(r, 'drift-log.md'), '# Drift log\n\n| Date | What changed | Why | On-plan alternative | Impact | Decided by |\n|---|---|---|---|---|---|\n');
  for (const [f, t] of Object.entries(milestones)) fs.writeFileSync(path.join(r, 'milestones', f), t);
  return d;
}
const kroot = d => path.join(d, 'knowledge');
const two = () => project({
  'm21-board.md': ms('M21', 'Board', 'active', ['- [x] T1 Model', '- [ ] T2 Editor', '- [ ] T3 Share'], { changes: ['board-editor'], branches: ['board'] }),
  'm22-search.md': ms('M22', 'Search', 'active', ['- [ ] T1 Links']),
  'm23-later.md': ms('M23', 'Later', 'planned', ['- [ ] T1 Later']),
}, ['M21', 'M22', 'M23']);
const rep = d => reportRoadmap(parseRoadmap(kroot(d)));
const track = (d, id) => resolveTrack(d, parseRoadmap(kroot(d)), { named: id });

// ---------- resolving the track ----------

test('track: remembered file, then branch, then the only active milestone', () => {
  const d = two();
  const p = parseRoadmap(kroot(d));
  const file = path.join(d, 'kit-track');
  assert.equal(resolveTrack(d, p, { file, branch: null }), null, 'two active milestones and nothing else: unknown');
  assert.equal(resolveTrack(d, p, { file, branch: 'board' }).id, 'M21');
  assert.equal(resolveTrack(d, p, { file, branch: 'board-editor' }).source, 'branch');
  fs.writeFileSync(file, 'M22\n');
  const t = resolveTrack(d, p, { file, branch: 'board' });
  assert.deepEqual([t.id, t.source], ['M22', 'remembered']);
  fs.writeFileSync(file, 'M99\n');
  assert.equal(resolveTrack(d, p, { file, branch: 'board' }).id, 'M21', 'a stale remembered track falls through');
});

test('track --set refuses an unknown ID and remembers a known one; --clear forgets it', () => {
  const d = two();
  const file = path.join(d, 'kit-track');
  assert.throws(() => trackCmd(d, kroot(d), { set: 'M99', file }), /not an open milestone/);
  assert.equal(fs.existsSync(file), false);
  assert.equal(trackCmd(d, kroot(d), { set: 'M22', file }).set, 'M22');
  assert.equal(fs.readFileSync(file, 'utf8').trim(), 'M22');
  trackCmd(d, kroot(d), { clear: true, file });
  assert.equal(fs.existsSync(file), false);
});

test('track lives in the git folder: never a tracked file', { skip: !spawnSync('git', ['--version']).stdout }, () => {
  const d = two();
  spawnSync('git', ['init', '-q'], { cwd: d });
  const r = spawnSync(process.execPath, [path.resolve('plugins/kit/scripts/roadmap.mjs'), 'track', '--set', 'M22', '--dir', d], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(d, '.git', 'kit-track')));
  const show = spawnSync(process.execPath, [path.resolve('plugins/kit/scripts/roadmap.mjs'), 'track', '--dir', d], { encoding: 'utf8' });
  assert.match(show.stdout, /M22 Search \(from remembered\)/);
});

// ---------- next ----------

const os = (...changes) => ({ root: {}, changes: changes.map(name => ({ name, completedTasks: 0, totalTasks: 3, lastModified: '2026-12-01T10:00:00Z', status: 'in-progress' })) });

test('next stays on the track: its first open task, never another milestone', () => {
  const d = two();
  const s = suggest({ openspec: os(), statusOf: () => null, map, roadmap: rep(d), track: track(d, 'M22') });
  assert.match(s.reason, /^For M22: next is T1 Links/);
  assert.match(s.reason, /last open task on M22/);
  assert.equal(s.track.id, 'M22');
  assert.match(format(s), /^Track: M22 Search/);
});

test('next on a track ignores changes that belong to other tracks', () => {
  const d = two();
  const s = suggest({ openspec: os('board-editor'), statusOf: () => ({ isPlanningComplete: true }), map, roadmap: rep(d), track: track(d, 'M22') });
  assert.match(s.reason, /^For M22:/);
  const mine = suggest({ openspec: os('board-editor'), statusOf: () => ({ isPlanningComplete: true }), map, roadmap: rep(d), track: track(d, 'M21') });
  assert.equal(mine.change, 'board-editor');
});

test('next with no open tasks on the track asks what to pick and lists the other tracks', () => {
  const d = project({
    'm21-board.md': ms('M21', 'Board', 'active', ['- [x] T1 Model']),
    'm22-search.md': ms('M22', 'Search', 'active', ['- [ ] T1 Links']),
  }, ['M21', 'M22']);
  const s = suggest({ openspec: os(), statusOf: () => null, map, roadmap: rep(d), track: track(d, 'M21') });
  assert.match(s.reason, /M21: Board has no open tasks left\. Ask the user what to pick next/);
  assert.deepEqual(s.choose, ['M22 Search']);
});

test('next with two active milestones and no track asks which track', () => {
  const d = two();
  const s = suggest({ openspec: os(), statusOf: () => null, map, roadmap: rep(d), activeMilestones: [{ id: 'M21', title: 'Board' }, { id: 'M22', title: 'Search' }] });
  assert.equal(s.use, 'pick a track');
  assert.deepEqual(s.choose, ['M21 Board', 'M22 Search']);
});

test('next with one active milestone and no track behaves as before', () => {
  const d = project({ 'm21-board.md': ms('M21', 'Board', 'active', ['- [ ] T1 Model']) }, ['M21']);
  const s = suggest({ openspec: os(), statusOf: () => null, map, roadmap: rep(d), activeMilestones: [{ id: 'M21', title: 'Board' }] });
  assert.match(s.reason, /^Next on the roadmap: M21 T1 Model/);
  assert.equal(s.track, undefined);
});

// ---------- status ----------

test('status lists the session track first, marked this session', () => {
  const d = two();
  const s = projectStatus(d, { git: null, openspec: false, track: 'M22' });
  assert.equal(s.track.id, 'M22');
  assert.equal(s.sections.now.rows[0].id, 'M22');
  assert.equal(s.sections.now.rows[0].thisSession, true);
  const none = projectStatus(d, { git: null, openspec: false, trackOpts: { file: null, branch: null } });
  assert.equal(none.track, null);
});

// ---------- notes, Now per milestone, drift merge ----------

test('note adds a dated line under the milestone Notes and touches no other file', () => {
  const d = two();
  const before = fs.readFileSync(path.join(d, 'knowledge', 'roadmaps', 'roadmap.md'), 'utf8');
  addNote(kroot(d), { id: 'M21', text: 'fixed the login typo', date: '2026-12-18' });
  addNote(kroot(d), { id: 'M21', text: 'second', date: '2026-12-18' });
  const m = fs.readFileSync(path.join(d, 'knowledge', 'roadmaps', 'milestones', 'm21-board.md'), 'utf8');
  assert.match(m, /## Notes\n\n- 2026-12-18 fixed the login typo\n- 2026-12-18 second\n$/);
  assert.equal(fs.readFileSync(path.join(d, 'knowledge', 'roadmaps', 'roadmap.md'), 'utf8'), before);
  assert.throws(() => addNote(kroot(d), { id: 'M21', text: '  ' }), /--text is required/);
});

test('now --id sets one Now line per milestone and the report lists it under Now', () => {
  const d = project({ 'm21-board.md': ms('M21', 'Board', 'active', ['- [ ] T1 Model'], { notes: ['Resume: x', '', '- 2026-12-01 old note'] }) }, ['M21']);
  setMilestoneNow(kroot(d), { id: 'M21', text: 'T1 under way' });
  setMilestoneNow(kroot(d), { id: 'M21', text: 'T1 almost done' });
  const m = fs.readFileSync(path.join(d, 'knowledge', 'roadmaps', 'milestones', 'm21-board.md'), 'utf8');
  assert.equal((m.match(/^Now: /gm) ?? []).length, 1);
  assert.match(m, /Resume: x/);
  assert.match(m, /- 2026-12-01 old note/);
  assert.match(formatReport(rep(d)), /Now\n {2}Building\.\n {2}M21: T1 almost done/);
});

test('drift writes and new roadmaps keep roadmaps/.gitattributes with merge=union, once', () => {
  const d = two();
  addDrift(kroot(d), { what: 'a', why: 'b' });
  addDrift(kroot(d), { what: 'c', why: 'd' });
  const ga = fs.readFileSync(path.join(d, 'knowledge', 'roadmaps', '.gitattributes'), 'utf8');
  assert.equal(ga, `${UNION_LINE}\n`);
  const e = tmpDir('kit-agent-tracks-new-');
  newRoadmap(path.join(e, 'knowledge'));
  assert.ok(fs.readFileSync(path.join(e, 'knowledge', 'roadmaps', '.gitattributes'), 'utf8').includes(UNION_LINE));
});

test('two branches that each add a drift entry merge with no conflict and both kept', { skip: !spawnSync('git', ['--version']).stdout }, () => {
  const d = two();
  const g = (...a) => { const r = spawnSync('git', a, { cwd: d, encoding: 'utf8' }); assert.equal(r.status, 0, `${a.join(' ')}: ${r.stderr}`); return r.stdout; };
  g('init', '-q', '-b', 'main');
  g('config', 'user.email', 'test@example.com'); g('config', 'user.name', 'Test'); g('config', 'core.autocrlf', 'false');
  addDrift(kroot(d), { date: '2026-12-01', what: 'base', why: 'x' });
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'a');
  addDrift(kroot(d), { date: '2026-12-02', what: 'from a', why: 'x' });
  g('add', '-A'); g('commit', '-q', '-m', 'a');
  g('checkout', '-q', 'main');
  addDrift(kroot(d), { date: '2026-12-03', what: 'from main', why: 'x' });
  g('add', '-A'); g('commit', '-q', '-m', 'main');
  g('merge', '-q', '--no-edit', 'a');
  const log = parseRoadmap(kroot(d)).drift.map(x => x.raw).join('\n');
  assert.match(log, /from a/);
  assert.match(log, /from main/);
  assert.equal(g('status', '--porcelain'), '', 'clean merge');
});

test('an explore record that moved into a PRD is no longer a track', () => {
  const d = two();
  const ex = path.join(d, 'knowledge', 'explore');
  fs.mkdirSync(ex, { recursive: true });
  fs.writeFileSync(path.join(ex, 'open-idea.md'), '---\ntitle: Open idea\n---\n\n# Open idea\n');
  fs.writeFileSync(path.join(ex, 'done-idea.md'), '---\ntitle: Done idea\nprd: prds/done-idea.md\n---\n\n# Done idea\n');
  const file = path.join(d, 'kit-track');
  assert.equal(trackCmd(d, kroot(d), { set: 'open-idea', file }).track.kind, 'explore');
  assert.throws(() => trackCmd(d, kroot(d), { set: 'done-idea', file }), /now in PRD prds\/done-idea\.md/);
  fs.writeFileSync(file, 'done-idea\n');
  assert.equal(resolveTrack(d, parseRoadmap(kroot(d)), { file, branch: 'board' }).id, 'M21', 'a remembered explore now in a PRD falls through');
});
