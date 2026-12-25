import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpDir } from '../../tools/test-root.mjs';
import { localDate } from '../../plugins/kit/scripts/local-date.mjs';
import { readLooseEnds, looseSummary, add, important, block, seen, changeKind, done, drop, list, analysis, renumber, renderItem } from '../../plugins/kit/scripts/loose-ends.mjs';

const SCRIPT = fileURLToPath(new URL('../../plugins/kit/scripts/loose-ends.mjs', import.meta.url));

function project(files = {}) {
  const d = tmpDir('kit-loose-');
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true });
    fs.writeFileSync(path.join(d, rel), text);
  }
  return d;
}
const file = d => path.join(d, 'knowledge', 'loose-ends.md');
const folder = d => path.join(d, 'knowledge', 'loose-ends');
const names = d => { try { return fs.readdirSync(folder(d)).sort(); } catch { return []; } };
const textOf = (d, id) => { for (const n of names(d)) { const t = fs.readFileSync(path.join(folder(d), n), 'utf8'); if (t.startsWith(`# ${id} `)) return t; } return null; };
const hasGit = Boolean(spawnSync('git', ['--version']).stdout);
function repo(d) {
  const g = (...a) => { const r = spawnSync('git', a, { cwd: d, encoding: 'utf8' }); assert.equal(r.status, 0, `${a.join(' ')}: ${r.stderr}`); return r.stdout; };
  g('init', '-q', '-b', 'main');
  g('config', 'user.email', 'test@example.com'); g('config', 'user.name', 'Test'); g('config', 'core.autocrlf', 'false');
  return g;
}
/** An old-style loose-ends.md, as kit 2.6 wrote it. */
function oldFile(items, next = items.length + 1) {
  const state = { next, items: items.map((x, n) => ({ id: `L${n + 1}`, text: x.text ?? `item ${n + 1}`, kind: x.kind ?? 'idea', origin: 'chat', tags: [], important: null, blocks: null, source: 'chat', added: '2026-12-01', seen: ['2026-12-01'], state: x.state ?? 'open', closed: x.closed ?? null, history: [] })) };
  return `# Loose ends\n\n| Id |\n|---|\n\n<!-- kit-loose-ends-data ${JSON.stringify(state)} -->\n`;
}
const one = (d, x = {}) => add(d, { text: 'openspec not on agent PATH', kind: 'friction', origin: 'chat', tags: 'windows', ...x }).added[0];

// ---------- 1.2 file, add, IDs, unreadable ----------

test('add to a project with no file: L1, open, today, source chat, one file in the folder named by date, not ID', () => {
  const d = project();
  assert.equal(readLooseEnds(d).exists, false);
  const it = one(d);
  assert.deepEqual([it.id, it.state, it.source, it.tags], ['L1', 'open', 'chat', ['windows']]);
  assert.equal(it.added, localDate(), 'the local date, as the script writes it: UTC differs around midnight');
  assert.equal(fs.existsSync(file(d)), false, 'no loose-ends.md any more');
  const [n] = names(d);
  assert.match(n, new RegExp(`^${localDate()}-[0-9a-f]{6}\\.md$`));
  const text = fs.readFileSync(path.join(folder(d), n), 'utf8');
  assert.match(text, /^# L1 openspec not on agent PATH\n/);
  assert.match(text, /<!-- kit-loose-end \{/);
});

test('an update writes only that item\'s file', () => {
  const d = project();
  one(d); one(d, { text: 'b' });
  const before = Object.fromEntries(names(d).map(n => [n, fs.readFileSync(path.join(folder(d), n), 'utf8')]));
  done(d, { id: 'L2', reason: 'fixed' });
  const changed = names(d).filter(n => fs.readFileSync(path.join(folder(d), n), 'utf8') !== before[n]);
  assert.equal(changed.length, 1);
  assert.match(fs.readFileSync(path.join(folder(d), changed[0]), 'utf8'), /^# L2 b/);
});

test('the next ID is the highest across the old file and the folder, plus one', () => {
  const d = project({ 'knowledge/loose-ends.md': oldFile([{}, {}, {}]) });
  assert.equal(readLooseEnds(d).items.length, 3, 'the old file is read before any write');
  assert.equal(one(d).id, 'L4');
  assert.equal(one(d, { text: 'b' }).id, 'L5');
});

test('old file kept: never written; a changed old item goes to <ID>.md and takes its row\'s place', () => {
  const d = project({ 'knowledge/loose-ends.md': oldFile([{}, { text: 'c --> d' }, { kind: 'debt' }]) });
  const oldText = fs.readFileSync(file(d), 'utf8');
  one(d, { text: 'new one' });
  done(d, { id: 'L2', reason: 'fixed' });
  assert.equal(fs.readFileSync(file(d), 'utf8'), oldText, 'loose-ends.md is unchanged');
  assert.deepEqual(names(d).filter(n => /^L\d+\.md$/.test(n)), ['L2.md'], 'only the changed old item gets a file');
  const items = readLooseEnds(d).items;
  assert.deepEqual(items.map(i => [i.id, i.state]), [['L1', 'open'], ['L2', 'done'], ['L3', 'open'], ['L4', 'open']]);
  assert.equal(items[1].text, 'c --> d', '"-->" survives the comment');
  seen(d, { id: 'L1' });
  assert.equal(readLooseEnds(d).items.length, 4, 'a second change writes the same <ID>.md, no duplicate');
  assert.deepEqual(list(d).clashes, []);
});

test('renumber never takes an old item: the other one of the clash gets the new ID', () => {
  const d = project({ 'knowledge/loose-ends.md': oldFile([{ text: 'old' }]) });
  one(d, { text: 'mine' });
  const f = names(d).map(n => path.join(folder(d), n))[0];
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/# L2 /, '# L1 ').replace('"id":"L2"', '"id":"L1"'));
  assert.throws(() => renumber(d, { id: 'L1', file: 'knowledge/loose-ends.md' }), /old item and keeps its ID/);
  const r = renumber(d, { id: 'L1' });
  assert.deepEqual([r.text, r.id, r.was], ['mine', 'L2', 'L1']);
});

test('two branches add a loose end: no conflict, both listed', { skip: !hasGit }, () => {
  const d = project({ 'knowledge/loose-ends.md': oldFile([{}, {}]) });
  const g = repo(d);
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  one(d, { text: 'from bob' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  one(d, { text: 'from alice' });
  g('add', '-A'); g('commit', '-q', '-m', 'alice');
  g('merge', '-q', '--no-edit', 'bob');
  const texts = readLooseEnds(d).items.map(i => i.text);
  assert.ok(texts.includes('from bob') && texts.includes('from alice'));
});

test('two people edit different old items: no conflict, both closed', { skip: !hasGit }, () => {
  const d = project({ 'knowledge/loose-ends.md': oldFile([{}, {}, {}]) });
  const g = repo(d);
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  done(d, { id: 'L3', reason: 'bob fixed it' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  done(d, { id: 'L1', reason: 'alice fixed it' });
  g('add', '-A'); g('commit', '-q', '-m', 'alice');
  g('merge', '-q', '--no-edit', 'bob');
  const st = Object.fromEntries(readLooseEnds(d).items.map(i => [i.id, i.state]));
  assert.deepEqual(st, { L1: 'done', L2: 'open', L3: 'done' });
});

// ---------- duplicate IDs after a merge (tasks 1.3) ----------

test('clash found and fixed: list names both, renumber gives the later one the next free ID and was', { skip: !hasGit }, () => {
  const d = project();
  const g = repo(d);
  one(d, { text: 'base' });
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  one(d, { text: 'from bob' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  one(d, { text: 'from alice' });
  g('add', '-A'); g('commit', '-q', '-m', 'alice');
  g('merge', '-q', '--no-edit', 'bob');
  const l = list(d);
  assert.deepEqual(l.clashes.map(c => [c.id, c.items.map(i => i.text).sort()]), [['L2', ['from alice', 'from bob']]]);
  assert.throws(() => done(d, { id: 'L2', reason: 'x' }), /L2 is held by two items/);
  const r = renumber(d, { id: 'L2' });
  assert.deepEqual([r.id, r.was, r.text], ['L3', 'L2', 'from bob']);
  const byText = Object.fromEntries(readLooseEnds(d).items.map(i => [i.text, i.id]));
  assert.deepEqual(byText, { base: 'L1', 'from alice': 'L2', 'from bob': 'L3' });
  assert.deepEqual(list(d).clashes, []);
});

test('the later item is judged on main, also when run on a branch that merged main in', { skip: !hasGit }, () => {
  const d = project();
  const g = repo(d);
  one(d, { text: 'base' });
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  one(d, { text: 'from bob' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  one(d, { text: 'from alice' });
  g('add', '-A'); g('commit', '-q', '-m', 'alice');
  g('checkout', '-q', 'bob');
  g('merge', '-q', '--no-edit', 'main');
  assert.equal(renumber(d, { id: 'L2' }).text, 'from bob', "alice's item is on main first, so bob's is the later one");
});

test('merge main into your branch, then push it to main: the one already on main keeps its ID', { skip: !hasGit }, () => {
  const d = project();
  const g = repo(d);
  one(d, { text: 'base' });
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  one(d, { text: 'from bob' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  one(d, { text: 'from alice' });
  g('add', '-A'); g('commit', '-q', '-m', 'alice');
  g('checkout', '-q', 'bob');
  g('merge', '-q', '--no-edit', 'main');
  g('checkout', '-q', 'main');
  g('merge', '-q', '--ff-only', 'bob');
  assert.equal(renumber(d, { id: 'L2' }).text, 'from bob', "main's own line is the merge's second parent, where alice's item already was");
});

test('three items with one ID: the message counts them and says one run per later item', () => {
  const d = project();
  for (const text of ['a', 'b', 'c']) one(d, { text });
  for (const n of names(d)) { const f = path.join(folder(d), n); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/^# L\d+ /m, '# L1 ').replace(/"id":"L\d+"/, '"id":"L1"')); }
  const r = spawnSync(process.execPath, [SCRIPT, 'list', '--dir', d], { encoding: 'utf8' });
  assert.match(r.stdout, /L1 is held by 3 items after a merge: .*Renumber the 2 later ones, one run each: loose-ends\.mjs renumber --id L1/);
  assert.throws(() => done(d, { id: 'L1', reason: 'x' }), /L1 is held by 3 items/);
});

test('a date not shaped YYYY-MM-DD is refused before anything is written, also in a batch', () => {
  const d = project();
  assert.throws(() => one(d, { date: '2026/12/25' }), /date/);
  assert.throws(() => one(d, { date: '../x' }), /date/);
  assert.throws(() => one(d, { date: '2026-13-40' }), /--date must be YYYY-MM-DD/);
  const batch = path.join(d, 'batch.json');
  fs.writeFileSync(batch, JSON.stringify([{ text: 'fine', kind: 'idea', origin: 'chat' }, { text: 'bad', kind: 'idea', origin: 'chat', date: '2026/12/25' }]));
  assert.throws(() => add(d, { batch }), /item 2: .*date/);
  assert.deepEqual(names(d), []);
  assert.equal(fs.existsSync(path.join(d, 'knowledge', 'x.md')), false);
});

test('two people close the same old item: the only conflict is its own file, and the reader says to fix it from git', { skip: !hasGit }, () => {
  const d = project({ 'knowledge/loose-ends.md': oldFile([{}, {}]) });
  const g = repo(d);
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'bob');
  done(d, { id: 'L2', reason: 'bob fixed it' });
  one(d, { text: 'from bob' });
  g('add', '-A'); g('commit', '-q', '-m', 'bob');
  g('checkout', '-q', 'main');
  done(d, { id: 'L2', reason: 'alice fixed it' });
  g('add', '-A'); g('commit', '-q', '-m', 'alice');
  const m = spawnSync('git', ['merge', '--no-edit', 'bob'], { cwd: d, encoding: 'utf8' });
  assert.notEqual(m.status, 0, 'a real conflict: two closing reasons for one item');
  const conflicted = spawnSync('git', ['diff', '--name-only', '--diff-filter=U'], { cwd: d, encoding: 'utf8' }).stdout.trim().split('\n');
  assert.deepEqual(conflicted, ['knowledge/loose-ends/L2.md']);
  assert.throws(() => list(d), /loose-ends\/L2\.md can't be read \(merge conflict or hand edit\?\): fix it from git/);
});

test('an L<n>.md that replaces no old row is a normal item in a clash', () => {
  const d = project();
  one(d, { text: 'dated', date: '2026-12-01' });
  fs.writeFileSync(path.join(folder(d), 'L1.md'), renderItem({ ...readLooseEnds(d).items[0], text: 'by id', added: '2026-12-05' }));
  assert.equal(renumber(d, { id: 'L1' }).text, 'by id');
});

test('two old rows with one ID: named, and renumber says to fix it from git', () => {
  const d = project({ 'knowledge/loose-ends.md': oldFile([{ text: 'x' }, { text: 'y' }]).replace('"id":"L2"', '"id":"L1"') });
  assert.equal(list(d).clashes[0].id, 'L1');
  assert.throws(() => renumber(d, { id: 'L1' }), /both are old rows in loose-ends\.md: fix the duplicate there from git/);
});

test('a loose-ends path that exists but is not a folder stops the reader, never looks empty', () => {
  const d = project({ 'knowledge/loose-ends': 'oops' });
  assert.throws(() => readLooseEnds(d), /loose-ends can't be read/);
});

test('clash left as it is: nothing changes, named again on the next list', () => {
  const d = project();
  one(d, { text: 'a' }); one(d, { text: 'b' });
  const f2 = names(d).map(n => path.join(folder(d), n)).find(f => fs.readFileSync(f, 'utf8').startsWith('# L2 '));
  fs.writeFileSync(f2, fs.readFileSync(f2, 'utf8').replace(/# L2 /, '# L1 ').replace('"id":"L2"', '"id":"L1"'));
  assert.equal(list(d).clashes[0].id, 'L1');
  assert.equal(list(d).clashes[0].id, 'L1', 'still there');
  const out = spawnSync(process.execPath, [SCRIPT, 'list', '--dir', d], { encoding: 'utf8' }).stdout;
  assert.match(out, /L1 is held by 2 items after a merge: .*renumber --id L1/);
  assert.ok(out.includes('"a" (') && out.includes('"b" ('), 'both texts named');
});

test('renumber: without git the later added date wins, then the file name; --file picks one; no clash refused', () => {
  const d = project();
  one(d, { text: 'old', date: '2026-12-01' }); one(d, { text: 'new', date: '2026-12-05' });
  const f2 = names(d).map(n => path.join(folder(d), n)).find(f => fs.readFileSync(f, 'utf8').startsWith('# L2 '));
  fs.writeFileSync(f2, fs.readFileSync(f2, 'utf8').replace(/# L2 /, '# L1 ').replace('"id":"L2"', '"id":"L1"'));
  assert.equal(renumber(d, { id: 'L1' }).text, 'new');
  assert.throws(() => renumber(d, { id: 'L1' }), /only one item is L1/);
  assert.match(fs.readFileSync(f2, 'utf8'), /^# L2 new/);
  assert.match(fs.readFileSync(f2, 'utf8'), /"was":"L1"/);
});

test('renderItem is stable: same item, same bytes', () => {
  const it = { id: 'L1', text: 'a', kind: 'idea', origin: 'chat', tags: [], important: null, blocks: null, source: 'chat', added: '2026-12-01', seen: ['2026-12-01'], state: 'open', closed: null, history: [] };
  assert.equal(renderItem(it), renderItem({ ...it }));
});

test('IDs never reused: L3 after a dropped L2', () => {
  const d = project();
  one(d); one(d, { text: 'b' });
  drop(d, { id: 'L2', reason: 'out of scope' });
  assert.equal(one(d, { text: 'c' }).id, 'L3');
});

test('unknown kind or origin refused, nothing written', () => {
  const d = project();
  assert.throws(() => one(d, { kind: 'urgent' }), /--kind must be one of: check, friction, debt, idea, cleanup, accepted/);
  assert.throws(() => one(d, { origin: 'slack' }), /--origin must be one of/);
  assert.deepEqual(names(d), []);
});

test('hand-edited file: the script stops and leaves it unchanged', () => {
  const d = project({ 'knowledge/loose-ends.md': '# Loose ends\n\n<!-- kit-loose-ends-data {broken -->\n' });
  const before = fs.readFileSync(file(d), 'utf8');
  assert.throws(() => one(d), /can't be read .*fix it from git/);
  assert.equal(fs.readFileSync(file(d), 'utf8'), before);
  assert.equal(looseSummary(d).unreadable, true);
  const e = project({ 'knowledge/loose-ends/2026-12-01-abcdef.md': '# L1 x\n\n<<<<<<< HEAD\n' });
  assert.throws(() => one(e), /loose-ends\/2026-12-01-abcdef\.md can't be read .*fix it from git/);
});

// ---------- 1.3 batch, important, block, seen, kind, done, drop ----------

test('batch: all or nothing', () => {
  const d = project();
  const b = path.join(d, 'batch.json');
  fs.writeFileSync(b, JSON.stringify([{ text: 'a', kind: 'check', origin: 'verify' }, { text: 'b', kind: 'nope', origin: 'chat' }]));
  assert.throws(() => add(d, { batch: b }), /item 2: --kind/);
  assert.deepEqual(names(d), []);
  fs.writeFileSync(b, JSON.stringify([{ text: 'a', kind: 'check', origin: 'verify' }, { text: 'b', kind: 'cleanup', origin: 'chat' }]));
  assert.deepEqual(add(d, { batch: b }).added.map(i => i.id), ['L1', 'L2']);
});

test("important: the agent's mark is stored with by and reason; removable; accepted refused", () => {
  const d = project();
  one(d);
  important(d, { id: 'L1', on: true, by: 'agent', reason: 'costs time every session' });
  assert.deepEqual(readLooseEnds(d).items[0].important.by, 'agent');
  assert.equal(readLooseEnds(d).items[0].important.reason, 'costs time every session');
  important(d, { id: 'L1', on: false });
  assert.equal(readLooseEnds(d).items[0].important, null);
  one(d, { text: 'C9', kind: 'accepted', origin: 'review' });
  assert.throws(() => important(d, { id: 'L2', on: true }), /accepted item can't be important: change its kind first/);
  assert.throws(() => one(d, { text: 'x', kind: 'accepted', important: true }), /can't be important/);
});

test('block: milestone, change (active or archived) and loose end accepted; unknown refused', () => {
  const d = project({
    'knowledge/roadmaps/milestones/m12.md': '---\nid: M12\ntitle: Proof\nstatus: planned\n---\n',
    'openspec/changes/tables/proposal.md': '# P\n',
    'openspec/changes/archive/2026-10-17-kit-status/proposal.md': '# P\n',
  });
  one(d); one(d, { text: 'b' });
  for (const t of ['M12', 'tables', 'L2']) assert.equal(block(d, { id: 'L1', target: t }).blocks, t);
  assert.throws(() => block(d, { id: 'L1', target: 'kit-status' }), /is archived: only open work can be blocked/, 'verify C1');
  assert.throws(() => block(d, { id: 'L1', target: 'M99' }), /block target "M99" not found/);
  assert.throws(() => block(d, { id: 'L1', target: 'L1' }), /can't block itself/);
  assert.equal(block(d, { id: 'L1', clear: true }).blocks, null);
});

test('seen again: count 2 with both dates', () => {
  const d = project();
  one(d, { date: '2026-10-17' });
  seen(d, { id: 'L1', date: '2026-10-18' });
  assert.deepEqual(readLooseEnds(d).items[0].seen, ['2026-10-17', '2026-10-18']);
  assert.deepEqual(analysis(d).seenAgain, [{ id: 'L1', text: 'openspec not on agent PATH', seen: 2 }]);
});

test('kind change with its reason; then it can be important', () => {
  const d = project();
  one(d, { text: 'C9', kind: 'accepted', origin: 'review' });
  assert.throws(() => changeKind(d, { id: 'L1', to: 'debt' }), /--reason is required/);
  changeKind(d, { id: 'L1', to: 'debt', reason: 'it started to hurt', date: '2026-10-20' });
  const it = readLooseEnds(d).items[0];
  assert.equal(it.kind, 'debt');
  assert.deepEqual(it.history, [{ date: '2026-10-20', what: 'kind accepted -> debt', reason: 'it started to hurt' }]);
  important(d, { id: 'L1', on: true });
});

test('done and dropped: reason and date kept; gone from the list; closed items refuse changes', () => {
  const d = project();
  one(d); one(d, { text: 'b', kind: 'idea' });
  drop(d, { id: 'L2', reason: 'out of scope', date: '2026-10-18' });
  done(d, { id: 'L1', reason: 'PATH fixed' });
  const items = readLooseEnds(d).items;
  assert.deepEqual(items[1].closed, { date: '2026-10-18', reason: 'out of scope' });
  assert.equal(items[1].state, 'dropped');
  assert.equal(list(d).groups.flatMap(g => g.items).length, 0);
  assert.throws(() => seen(d, { id: 'L1' }), /L1 is done/);
  assert.throws(() => drop(d, { id: 'L1' }), /L1 is done/);
});

// ---------- 1.4 list, analysis, CLI ----------

test('list: grouped, important first within a group', () => {
  const d = project();
  one(d, { text: 'friction', kind: 'friction' });
  one(d, { text: 'check', kind: 'check' });
  important(d, { id: 'L2', on: true });
  one(d, { text: 'i1', kind: 'idea' }); one(d, { text: 'i2', kind: 'idea' });
  one(d, { text: 'acc', kind: 'accepted', origin: 'review' });
  const g = Object.fromEntries(list(d).groups.map(x => [x.name, x.items.map(i => i.id)]));
  assert.deepEqual(g, { 'must look at': ['L2', 'L1'], 'will do anyway': [], 'might do': ['L3', 'L4'], 'nothing to do': ['L5'] });
});

test('analysis: counts by state, kind, origin, tag; important share', () => {
  const d = project();
  for (let n = 1; n <= 10; n++) one(d, { text: `t${n}`, kind: n <= 5 ? 'idea' : 'check', origin: n <= 4 ? 'chat' : 'build', tags: n % 2 ? 'ui' : '' });
  for (const id of ['L1', 'L2', 'L3']) done(d, { id, reason: 'done' });
  drop(d, { id: 'L4', reason: 'no' });
  important(d, { id: 'L5', on: true }); important(d, { id: 'L6', on: true });
  const a = analysis(d);
  assert.deepEqual(a.byState, { done: 3, dropped: 1, open: 6 });
  assert.equal(a.byOrigin.chat, 4);
  assert.deepEqual(a.byKind, { idea: 5, check: 5 });
  assert.equal(a.byTag.ui, 5);
  assert.equal(a.importantShare, 33);
});

test('CLI: add, list --json, analysis; error: on bad input with exit 1', () => {
  const d = project();
  const cli = (...a) => spawnSync(process.execPath, [SCRIPT, ...a, '--dir', d], { encoding: 'utf8' });
  let r = cli('add', '--text', 'Delete the temp clone', '--kind', 'cleanup', '--origin', 'chat');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /added L1 \[cleanup\] Delete the temp clone/);
  r = cli('list', '--json');
  assert.equal(JSON.parse(r.stdout).groups.find(g => g.name === 'might do').items[0].id, 'L1');
  assert.match(cli('analysis').stdout, /1 loose ends/);
  r = cli('add', '--text', 'x', '--kind', 'urgent', '--origin', 'chat');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^error: --kind must be one of/);
  assert.match(cli('list').stdout, /might do \(1\)\n  {3}L1 \[cleanup\] Delete the temp clone/);
});

// ---------- verify C1, C4 ----------

test('verify C1: finished targets refused (done milestone, closed loose end)', () => {
  const d = project({ 'knowledge/roadmaps/done/m11.md': '---\nid: M11\ntitle: Done one\nstatus: done\n---\n' });
  one(d); one(d, { text: 'b' });
  drop(d, { id: 'L2', reason: 'no' });
  assert.throws(() => block(d, { id: 'L1', target: 'M11' }), /"M11" is done: only open work/);
  assert.throws(() => block(d, { id: 'L1', target: 'L2' }), /"L2" is dropped: only open work/);
});

test('verify C4: writes go through a temp file; none is left behind', () => {
  const d = project();
  one(d); one(d, { text: 'b' });
  assert.deepEqual(names(d).filter(n => n.includes('.tmp')), []);
});

// ---------- several-people 1.5: every reader goes through readLooseEnds ----------

test('no kit script but loose-ends.mjs reads loose-ends.md or the folder directly', () => {
  const scripts = fileURLToPath(new URL('../../plugins/kit/scripts/', import.meta.url));
  const direct = fs.readdirSync(scripts).filter(n => n.endsWith('.mjs') && n !== 'loose-ends.mjs')
    .filter(n => /['"`/]loose-ends(\.md)?['"`]/.test(fs.readFileSync(path.join(scripts, n), 'utf8')));
  assert.deepEqual(direct, [], `read loose ends through readLooseEnds or looseSummary instead: ${direct.join(', ')}`);
});
