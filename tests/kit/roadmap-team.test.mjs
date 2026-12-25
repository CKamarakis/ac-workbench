// several-people-on-one-repo group 3 (spec roadmap "Duplicate milestone ID after a merge", "Adding a milestone
// leaves roadmap.md alone"; design D3, D4): milestones placed by after/before, duplicates renumbered on a yes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpDir } from '../../tools/test-root.mjs';
import { parseRoadmap, checkRoadmap, reportRoadmap, addMilestone, setOrder, renumberMilestone } from '../../plugins/kit/scripts/roadmap.mjs';

const SCRIPT = fileURLToPath(new URL('../../plugins/kit/scripts/roadmap.mjs', import.meta.url));
const hasGit = Boolean(spawnSync('git', ['--version']).stdout);

function project({ order = [], milestones = {} } = {}) {
  const d = tmpDir('kit-roadmap-team-');
  const r = path.join(d, 'knowledge', 'roadmaps');
  fs.mkdirSync(path.join(r, 'milestones'), { recursive: true });
  fs.mkdirSync(path.join(r, 'done'), { recursive: true });
  fs.writeFileSync(path.join(r, 'roadmap.md'), ['# Roadmap', '', '## North star', '', 'Ship.', '', '## Principles', '', '- The user decides.', '', '## Order', '',
    ...order.map(id => `- ${id}`), '', '## Now', '', 'Building.', '', '## Waiting on you', '', ''].join('\n'));
  fs.writeFileSync(path.join(r, 'drift-log.md'), '# Drift log\n');
  for (const [f, t] of Object.entries(milestones)) fs.writeFileSync(path.join(r, 'milestones', f), t);
  return d;
}
const ms = (id, title, extra = '') => `---\nid: ${id}\ntitle: ${title}\nstatus: planned\n${extra}---\n\nA goal.\n\n## Tasks\n\n## Notes\n`;
const kroot = d => path.join(d, 'knowledge');
const R = d => path.join(d, 'knowledge', 'roadmaps');
const main = d => fs.readFileSync(path.join(R(d), 'roadmap.md'), 'utf8');
const rows = d => reportRoadmap(parseRoadmap(kroot(d))).rows.map(r => r.id);
const check = d => checkRoadmap(parseRoadmap(kroot(d)));
const base3 = () => project({ order: ['M1', 'M2', 'M3'], milestones: { 'm1-a.md': ms('M1', 'A'), 'm2-b.md': ms('M2', 'B'), 'm3-c.md': ms('M3', 'C') } });

// ---------- 3.3 add leaves roadmap.md alone ----------

test('add writes only the milestone file, with after: the last milestone; roadmap.md unchanged; the report places it', () => {
  const d = base3();
  const before = main(d);
  const r = addMilestone(kroot(d), { title: 'New' });
  assert.equal(r.id, 'M4');
  assert.equal(main(d), before);
  assert.match(fs.readFileSync(path.join(R(d), 'milestones/m4-new.md'), 'utf8'), /^after: M3$/m);
  assert.deepEqual(rows(d), ['M1', 'M2', 'M3', 'M4']);
  assert.deepEqual(check(d).broken, []);
});

test('add --after and --before place it there; two at one spot come in ID order; a chain follows its anchor', () => {
  const d = base3();
  addMilestone(kroot(d), { title: 'X', after: 'M1' });   // M4
  addMilestone(kroot(d), { title: 'Y', after: 'M1' });   // M5
  addMilestone(kroot(d), { title: 'Z', before: 'M3' });  // M6
  addMilestone(kroot(d), { title: 'W', after: 'M4' });   // M7, placed after a placed one
  assert.deepEqual(rows(d), ['M1', 'M4', 'M7', 'M5', 'M2', 'M6', 'M3']);
});

test('unknown place: after: M99 is listed last and check names M99', () => {
  const d = base3();
  fs.writeFileSync(path.join(R(d), 'milestones/m4-lost.md'), ms('M4', 'Lost', 'after: M99\n'));
  assert.deepEqual(rows(d), ['M1', 'M2', 'M3', 'M4']);
  const f = check(d).broken.find(x => /M99/.test(x.problem));
  assert.ok(f, JSON.stringify(check(d).broken));
  assert.match(f.problem, /M4 is placed after M99, which is unknown/);
});

test('add still refuses an anchor that does not exist, and writes nothing', () => {
  const d = base3();
  assert.throws(() => addMilestone(kroot(d), { title: 'X', after: 'M99' }), /M99 is not in the order/);
  assert.deepEqual(fs.readdirSync(path.join(R(d), 'milestones')).sort(), ['m1-a.md', 'm2-b.md', 'm3-c.md']);
});

test('reorder writes the full order and clears every after and before field', () => {
  const d = base3();
  addMilestone(kroot(d), { title: 'X', after: 'M1' });
  addMilestone(kroot(d), { title: 'Y', before: 'M1' });
  setOrder(kroot(d), { ids: ['M5', 'M1', 'M2', 'M4', 'M3'] });
  assert.match(main(d), /## Order\n\n- M5\n- M1\n- M2\n- M4\n- M3\n/);
  for (const n of fs.readdirSync(path.join(R(d), 'milestones'))) assert.doesNotMatch(fs.readFileSync(path.join(R(d), 'milestones', n), 'utf8'), /^(after|before):/m, n);
  assert.deepEqual(rows(d), ['M5', 'M1', 'M2', 'M4', 'M3']);
  assert.throws(() => setOrder(kroot(d), { ids: ['M1', 'M2', 'M3'] }), /same IDs/);
});

// ---------- 3.1 duplicate IDs ----------

test('check names two files with one ID with both titles and the renumber command', () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base'), 'm32-alice.md': ms('M32', 'Alice', 'after: M31\n'), 'm32-bob.md': ms('M32', 'Bob', 'after: M31\n') } });
  const f = check(d).broken.find(x => /M32/.test(x.problem));
  assert.match(f.problem, /M32 is used by two milestones: "Alice" \(milestones\/m32-alice\.md\) and "Bob" \(milestones\/m32-bob\.md\)/);
  assert.match(f.fix, /roadmap\.mjs renumber --id M32/);
});

test('renumber --file gives that one the next free ID in frontmatter and file name, with a was note; nothing else changes', () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base'), 'm32-alice.md': ms('M32', 'Alice', 'after: M31\n'), 'm32-bob.md': ms('M32', 'Bob', 'after: M31\n') } });
  const before = { main: main(d), alice: fs.readFileSync(path.join(R(d), 'milestones/m32-alice.md'), 'utf8'), base: fs.readFileSync(path.join(R(d), 'milestones/m31-base.md'), 'utf8') };
  const r = renumberMilestone(kroot(d), { id: 'M32', file: 'milestones/m32-bob.md', date: '2026-12-24' });
  assert.deepEqual([r.from, r.id, r.title], ['M32', 'M33', 'Bob']);
  assert.ok(!fs.existsSync(path.join(R(d), 'milestones/m32-bob.md')));
  const t = fs.readFileSync(path.join(R(d), 'milestones/m33-bob.md'), 'utf8');
  assert.match(t, /^id: M33$/m);
  assert.match(t, /^- 2026-12-24 was M32 \(renumbered after a merge\)$/m);
  assert.deepEqual({ main: main(d), alice: fs.readFileSync(path.join(R(d), 'milestones/m32-alice.md'), 'utf8'), base: fs.readFileSync(path.join(R(d), 'milestones/m31-base.md'), 'utf8') }, before);
  assert.deepEqual(rows(d), ['M31', 'M32', 'M33']);
  assert.deepEqual(check(d).broken, []);
  assert.throws(() => renumberMilestone(kroot(d), { id: 'M32' }), /only one milestone is M32/);
});

test('renumber changes the Order line too: the second of two M32 lines becomes M33', () => {
  const d = project({ order: ['M31', 'M32', 'M32'], milestones: { 'm31-base.md': ms('M31', 'Base'), 'm32-alice.md': ms('M32', 'Alice'), 'm32-bob.md': ms('M32', 'Bob') } });
  renumberMilestone(kroot(d), { id: 'M32', file: 'milestones/m32-bob.md' });
  assert.match(main(d), /## Order\n\n- M31\n- M32\n- M33\n/);
  assert.deepEqual(check(d).broken, []);
});

test('CLI: renumber on a yes prints what changed', () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base'), 'm32-alice.md': ms('M32', 'Alice', 'after: M31\n'), 'm32-bob.md': ms('M32', 'Bob', 'after: M31\n') } });
  const r = spawnSync(process.execPath, [SCRIPT, 'renumber', '--id', 'M32', '--file', 'milestones/m32-bob.md', '--dir', d], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /renumbered M32 -> M33: Bob \(milestones\/m33-bob\.md\)/);
});

// ---------- two people, real git ----------

test('two branches each add a milestone: no conflict, both listed in ID order after M31, then renumbered on main\'s history', { skip: !hasGit }, () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base') } });
  const g = (...a) => { const r = spawnSync('git', a, { cwd: d, encoding: 'utf8' }); assert.equal(r.status, 0, `${a.join(' ')}: ${r.stderr}`); return r.stdout; };
  g('init', '-q', '-b', 'main'); g('config', 'user.email', 'test@example.com'); g('config', 'user.name', 'Test'); g('config', 'core.autocrlf', 'false');
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  addMilestone(kroot(d), { title: 'Bob', after: 'M31' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  addMilestone(kroot(d), { title: 'Alice', after: 'M31' });
  g('add', '-A'); g('commit', '-q', '-m', 'alice');
  g('merge', '-q', '--no-edit', 'bob');
  assert.equal(g('status', '--porcelain'), '');
  assert.ok(check(d).broken.some(x => /M32 is used by two milestones/.test(x.problem)));
  const r = renumberMilestone(kroot(d), { id: 'M32' });
  assert.equal(r.title, 'Bob', "bob's file reached main later");
  assert.deepEqual(rows(d), ['M31', 'M32', 'M33']);
});

test('three people each merge main in and push in turn: the first one keeps M32, the others get new IDs in the order they arrived', { skip: !hasGit }, () => {
  const d = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base') } });
  const g = (...a) => { const r = spawnSync('git', a, { cwd: d, encoding: 'utf8' }); assert.equal(r.status, 0, `${a.join(' ')}: ${r.stderr}`); return r.stdout; };
  g('init', '-q', '-b', 'main'); g('config', 'user.email', 'test@example.com'); g('config', 'user.name', 'Test'); g('config', 'core.autocrlf', 'false');
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  for (const who of ['alice', 'bob', 'carol']) { g('checkout', '-q', '-b', who, 'main~0'); g('checkout', '-q', 'main'); }
  for (const who of ['alice', 'bob', 'carol']) {
    g('checkout', '-q', who);
    addMilestone(kroot(d), { title: who, after: 'M31' });
    g('add', '-A'); g('commit', '-q', '-m', who);
  }
  for (const who of ['alice', 'bob', 'carol']) {
    g('checkout', '-q', who);
    g('merge', '-q', '--no-edit', 'main');
    g('checkout', '-q', 'main');
    g('merge', '-q', '--ff-only', who);
  }
  const f = check(d).broken.find(x => /M32 is used by 3 milestones/.test(x.problem));
  assert.match(f.fix, /renumber the 2 added later, one run each: roadmap\.mjs renumber --id M32/);
  assert.equal(renumberMilestone(kroot(d), { id: 'M32' }).title, 'bob');
  assert.equal(renumberMilestone(kroot(d), { id: 'M32' }).title, 'carol');
  assert.deepEqual(rows(d), ['M31', 'M32', 'M33', 'M34']);
  assert.deepEqual(parseRoadmap(kroot(d)).milestones.filter(m => m.id !== 'M31').map(m => [m.id, m.title]).sort(), [['M32', 'alice'], ['M33', 'bob'], ['M34', 'carol']]);
  assert.equal(parseRoadmap(kroot(d)).milestones.find(m => m.id === 'M32').title, 'alice');
});

test('two people reorder at once: a real conflict in ## Order', { skip: !hasGit }, () => {
  const d = base3();
  const g = (...a) => spawnSync('git', a, { cwd: d, encoding: 'utf8' });
  g('init', '-q', '-b', 'main'); g('config', 'user.email', 'test@example.com'); g('config', 'user.name', 'Test'); g('config', 'core.autocrlf', 'false');
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  setOrder(kroot(d), { ids: ['M3', 'M1', 'M2'] });
  g('commit', '-q', '-am', 'bob');
  g('checkout', '-q', 'main');
  setOrder(kroot(d), { ids: ['M2', 'M1', 'M3'] });
  g('commit', '-q', '-am', 'alice');
  assert.notEqual(g('merge', '-q', '--no-edit', 'bob').status, 0, 'two orders, one person settles it');
});

test('the very first milestone has nothing to stand after, so it goes under ## Order', () => {
  const d = project();
  addMilestone(kroot(d), { title: 'First' });
  assert.match(main(d), /## Order\n\n- M1\n/);
  assert.doesNotMatch(fs.readFileSync(path.join(R(d), 'milestones/m1-first.md'), 'utf8'), /^(after|before):/m);
  addMilestone(kroot(d), { title: 'Second' });
  assert.deepEqual(rows(d), ['M1', 'M2']);
  assert.deepEqual(check(d).broken, []);
});

// ---------- group 3 review probes ----------

test('IDs match without case: after: m1 places it, renumber --id m32 works', () => {
  const d = base3();
  fs.writeFileSync(path.join(R(d), 'milestones/m4-x.md'), ms('M4', 'X', 'after: m1\n'));
  assert.deepEqual(rows(d), ['M1', 'M4', 'M2', 'M3']);
  const e = project({ order: ['M31'], milestones: { 'm31-base.md': ms('M31', 'Base'), 'm32-alice.md': ms('M32', 'Alice', 'after: M31\n'), 'm32-bob.md': ms('M32', 'Bob', 'after: M31\n') } });
  assert.equal(renumberMilestone(kroot(e), { id: 'm32', file: 'milestones/m32-bob.md' }).id, 'M33');
});

test('one Order line, two files with that ID: both get a row, and three files are counted as three', () => {
  const d = project({ order: ['M1', 'M2'], milestones: { 'm1-a.md': ms('M1', 'A'), 'm2-b.md': ms('M2', 'B'), 'm2-c.md': ms('M2', 'C'), 'm2-d.md': ms('M2', 'D') } });
  assert.deepEqual(reportRoadmap(parseRoadmap(kroot(d))).rows.map(r => r.title), ['A', 'B', 'C', 'D']);
  assert.ok(check(d).broken.some(f => /M2 is used by 3 milestones: "B" .*, "C" .* and "D"/.test(f.problem)), JSON.stringify(check(d).broken));
});

test('an anchor that exists but has no place is named as that, not as a loop; add never stands after an unplaced one', () => {
  const d = project({ order: ['M1'], milestones: { 'm1-a.md': ms('M1', 'A'), 'm2-lost.md': ms('M2', 'Lost'), 'm3-x.md': ms('M3', 'X', 'after: M2\n') } });
  assert.ok(check(d).broken.some(f => /M3 is placed after M2, which has no place itself/.test(f.problem)), JSON.stringify(check(d).broken.map(f => f.problem)));
  const e = base3();
  fs.writeFileSync(path.join(R(e), 'milestones/m4-lost.md'), ms('M4', 'Lost', 'after: M99\n'));
  addMilestone(kroot(e), { title: 'New' });
  assert.match(fs.readFileSync(path.join(R(e), 'milestones/m5-new.md'), 'utf8'), /^after: M3$/m);
  assert.deepEqual(rows(e), ['M1', 'M2', 'M3', 'M5', 'M4']);
});

test('a loop is named as a loop', () => {
  const d = project({ order: ['M1'], milestones: { 'm1-a.md': ms('M1', 'A'), 'm2-x.md': ms('M2', 'X', 'after: M3\n'), 'm3-y.md': ms('M3', 'Y', 'after: M2\n') } });
  assert.ok(check(d).broken.some(f => /M2 is placed after M3, and M3 after it: a loop/.test(f.problem)), JSON.stringify(check(d).broken.map(f => f.problem)));
});
