import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggest, format } from '../../plugins/kit/scripts/next.mjs';
import { laneMap } from '../../plugins/kit/scripts/lanes.mjs';

const registry = {
  phases: ['brainstorm', 'artifacts', 'plan', 'build', 'verify', 'close', 'status'],
  tools: [
    { name: 'openspec', status: 'adopted', phases: ['brainstorm', 'artifacts', 'plan', 'build', 'verify', 'close'],
      skills: { brainstorm: '/openspec-explore', artifacts: '/openspec-propose', plan: '/openspec-continue-change', build: '/openspec-apply-change', verify: 'openspec validate --strict', close: '/openspec-archive-change' } },
    { name: 'kit-status', status: 'adopted', phases: ['status'], skills: { status: '/kit:status' } },
    { name: 'alt-flow', status: 'trial', overlaps: ['openspec'], skip_skills: ['x'], phases: ['build'], skills: { build: '/openspec-apply-change (worktree)' } },
  ],
};
const map = laneMap(registry);
const change = (name, done, total, lastModified = '2026-10-01T10:00:00Z') => ({ name, completedTasks: done, totalTasks: total, lastModified, status: 'in-progress' });
const status = arts => () => ({ artifacts: arts.map(([id, s]) => ({ id, status: s })) });

test('no OpenSpec in the folder -> /kit:start', () => {
  const s = suggest({ openspec: { root: null, changes: [] }, statusOf: () => null, map });
  assert.equal(s.use, '/kit:start');
});

test('no active change -> a message pointing to /kit:status (kit-status D6)', () => {
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map: kmap });
  assert.equal(s.phase, 'status');
  assert.equal(s.use, '/kit:status');
  assert.equal(s.reason, "Nothing open. Run /kit:status to see what's next, or /kit:roadmap to change the order.");
  // A phase with no owner is left out of the reason instead of being named by a hard-coded command (L17).
  assert.equal(suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map }).reason, "Nothing open. Run /kit:status to see what's next.");
});

test('nothing open, items left for later -> the count in the message', () => {
  const knowledge = K({ prds: [P('sidebar', 'Draft', { openQuestions: 1 })] });
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge, archived: { open: 2, oldest: '2026-10-12', changes: ['docs'] } });
  assert.equal(s.use, '/kit:status');
  assert.equal(s.reason, "Nothing open. 3 items left for later (2 from builds, 1 PRD question). Run /kit:status to see what's next, or /kit:roadmap to change the order.");
  assert.deepEqual(leftoverCount(knowledge, { open: 2 }), { builds: 2, prd: 1, loose: 0, total: 3 });
});

test('Ready PRD before status: no change and a Ready PRD -> propose it, not /kit:status', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: K({ prds: [P('gift-cards', 'Ready')] }) });
  assert.equal(s.use, '/openspec-propose');
});

test('planning incomplete: proposal done, specs next -> continue, naming the next artifact', () => {
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 0, 0)] }, statusOf: status([['proposal', 'done'], ['specs', 'ready'], ['design', 'ready'], ['tasks', 'blocked']]), map });
  assert.equal(s.phase, 'plan');
  assert.equal(s.use, '/openspec-continue-change');
  assert.equal(s.nextArtifact, 'specs');
  assert.match(format(s), /next artifact: specs/);
});

test('nothing written yet -> artifacts owner starts it', () => {
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 0, 0)] }, statusOf: status([['proposal', 'ready'], ['specs', 'blocked']]), map });
  assert.equal(s.phase, 'artifacts');
  assert.equal(s.use, '/openspec-propose');
});

test('tasks ready -> build owner, with the alternative for big changes', () => {
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 3, 10)] }, statusOf: () => ({ isPlanningComplete: true }), map });
  assert.equal(s.phase, 'build');
  assert.equal(s.use, '/openspec-apply-change');
  assert.match(s.reason, /7 of 10 tasks are open/);
  assert.deepEqual(s.alternatives, [{ tool: 'alt-flow', use: '/openspec-apply-change (worktree)' }]);
  assert.match(format(s), /alternative: \/openspec-apply-change \(worktree\) \(alt-flow\)/);
});

test('all tasks done -> verify, then close', () => {
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 10, 10)] }, statusOf: () => ({ isPlanningComplete: true }), map });
  assert.equal(s.phase, 'verify');
  assert.equal(s.use, 'openspec validate --strict');
  assert.equal(s.then, '/openspec-archive-change');
});

test('several active changes and none named -> list them to choose from (kit-status D6)', () => {
  const openspec = { root: {}, changes: [change('old', 1, 5, '2026-09-01T00:00:00Z'), change('new', 1, 5, '2026-10-01T00:00:00Z')] };
  const s = suggest({ openspec, statusOf: () => ({ isPlanningComplete: true }), map });
  assert.equal(s.phase, 'choose');
  assert.deepEqual(s.choose, ['new', 'old']);
  assert.match(format(s), /choose: new, old/);
  const picked = suggest({ openspec, statusOf: () => ({ isPlanningComplete: true }), map, change: 'old' });
  assert.equal(picked.change, 'old');
  assert.equal(picked.use, '/openspec-apply-change');
  assert.equal(picked.otherActive, undefined);
  assert.equal(suggest({ openspec, statusOf: () => null, map, change: 'nope' }).phase, 'choose');
});

test('owner comes from the lane map: changing the registry changes the suggestion', () => {
  const reg2 = { ...registry, tools: [{ ...registry.tools[0], skills: { ...registry.tools[0].skills, build: '/custom:build' } }] };
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 0, 4)] }, statusOf: () => ({ isPlanningComplete: true }), map: laneMap(reg2) });
  assert.equal(s.use, '/custom:build');
});

test('unowned phase is said plainly, never guessed', () => {
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map: laneMap({ phases: ['status'], tools: [] }) });
  assert.match(s.use, /no owner yet for "status"/);
});

// ---------- prd-pipeline 6.1: PRD-aware suggestions ----------
import { prdSuggest, prdLink, leftoverCount } from '../../plugins/kit/scripts/next.mjs';

const kmap = laneMap({
  phases: ['capture', 'prd', 'roadmap', ...registry.phases],
  tools: [...registry.tools, { name: 'kit', status: 'adopted', phases: ['capture', 'prd', 'roadmap'], skills: { capture: '/kit:capture', prd: '/kit:prd', roadmap: '/kit:roadmap' } }],
});
const P = (slug, status, extra = {}) => ({ path: `prds/${slug}.md`, slug, title: slug, status, sources: [], change: null, valid: true, errors: [], ...extra });
const K = ({ notes = [], prds = [], invalid = [], changes = [] } = {}) => ({ dir: 'knowledge', list: { exists: true, notes, prds, invalid }, changes });
const os0 = { root: {}, changes: [] };

test('prdLink reads the proposal line, with or without backticks', () => {
  assert.deepEqual(prdLink('Source: `PRD: knowledge/prds/gift-cards.md @ a1b2c3d`'), { path: 'knowledge/prds/gift-cards.md', commit: 'a1b2c3d' });
  assert.deepEqual(prdLink('PRD: knowledge/prds/x.md @ uncommitted'), { path: 'knowledge/prds/x.md', commit: 'uncommitted' });
  assert.equal(prdLink('no link here'), null);
});

test('Ready PRD without a change -> /openspec-propose naming it', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: K({ prds: [P('gift-cards', 'Ready'), P('later', 'Ready')] }) });
  assert.equal(s.use, '/openspec-propose');
  assert.equal(s.prd, 'knowledge/prds/gift-cards.md');
  assert.match(s.reason, /"gift-cards" is Ready/);
  assert.deepEqual(s.otherReady, ['later']);
  assert.match(format(s), /prd:   knowledge\/prds\/gift-cards\.md/);
});

test('Ready PRD already used by a change (proposal line) is not suggested again', () => {
  const k = K({ prds: [P('gift-cards', 'Ready')], changes: [{ name: 'gift-cards', archived: false, link: { path: 'knowledge/prds/gift-cards.md', commit: 'abc1234' } }] });
  const s = suggest({ openspec: { root: {}, changes: [change('gift-cards', 1, 5)] }, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge: k });
  assert.equal(s.phase, 'build');
});

test('PRD changed since planning -> review, naming the change', () => {
  const k = K({ prds: [P('gift-cards', 'Building', { change: 'gift-cards' })], changes: [{ name: 'gift-cards', archived: false, link: { path: 'knowledge/prds/gift-cards.md', commit: 'abc1234' } }] });
  const seen = [];
  const s = suggest({ openspec: { root: {}, changes: [change('gift-cards', 1, 5)] }, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge: k, changedSince: (p, c) => { seen.push([p, c]); return true; } });
  assert.deepEqual(seen, [['knowledge/prds/gift-cards.md', 'abc1234']]);
  assert.equal(s.phase, 'plan');
  assert.equal(s.change, 'gift-cards');
  assert.match(s.reason, /changed after change "gift-cards" was planned/);
});

test('unchanged PRD -> normal OpenSpec suggestion; unknown -> warning, not a guess', () => {
  const k = K({ prds: [P('gift-cards', 'Building', { change: 'gift-cards' })], changes: [{ name: 'gift-cards', archived: false, link: { path: 'knowledge/prds/gift-cards.md', commit: 'abc1234' } }] });
  const base = { openspec: { root: {}, changes: [change('gift-cards', 1, 5)] }, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge: k };
  assert.equal(suggest({ ...base, changedSince: () => false }).phase, 'build');
  const s = suggest({ ...base, changedSince: () => null });
  assert.equal(s.phase, 'build');
  assert.match(s.warnings.join(), /could not check whether PRD "gift-cards" changed/);
});

test('archived change -> ask whether the PRD is done or continues; never advise Shipped (L1, nothing written)', () => {
  const k = K({ prds: [P('gift-cards', 'Building', { change: 'gift-cards' })], changes: [{ name: 'gift-cards', archived: true, link: null }] });
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: k });
  assert.equal(s.use, '/kit:prd');
  assert.match(s.reason, /archived: is PRD "gift-cards" done, or does it continue in another change\? Mark it Shipped, or link the next change \(only on your yes\)/);
});

test('explore-stage: notes alone never lead to a suggestion (no /kit:prd, nothing about notes)', () => {
  const notes = ['A', 'B', 'C'].map(t => ({ path: `notes/${t}.md`, title: t }));
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: K({ notes }) });
  assert.notEqual(s.use, '/kit:prd');
  assert.doesNotMatch(s.reason, /note/i);
});

test('no knowledge folder -> same suggestion as before', () => {
  const without = suggest({ openspec: os0, statusOf: () => null, map: kmap });
  const missing = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: { dir: 'knowledge', list: { exists: false, notes: [], prds: [], invalid: [] }, changes: [] } });
  assert.deepEqual(missing, without);
  assert.equal(without.use, '/kit:status');
});

test('invalid PRDs are reported as warnings', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: K({ invalid: [{ path: 'prds/bad.md', errors: ['invalid status "Done"'] }] }) });
  assert.match(format(s), /WARNING invalid: prds\/bad\.md: invalid status "Done"/);
});

test('6.2 readKnowledge + gitChangedSince on a real temp repo', async () => {
  const fs = await import('node:fs'); const os = await import('node:os'); const path = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const { readKnowledge, gitChangedSince } = await import('../../plugins/kit/scripts/next.mjs');
  const d = tmpDir('kit-next-');
  const w = (rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
  const g = (...a) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: d, encoding: 'utf8' });
  w('knowledge/prds/gift-cards.md', '---\ntitle: G\nstatus: Building\nsources: []\nchange: gift-cards\n---\n\n## Scope\n\nS\n');
  g('init', '-q'); g('add', '.'); g('commit', '-qm', 'one');
  const c1 = g('rev-parse', '--short', 'HEAD').stdout.trim();
  w('openspec/changes/gift-cards/proposal.md', `# P\n\nPRD: \`knowledge/prds/gift-cards.md @ ${c1}\`\n`);
  w('openspec/changes/archive/2026-10-01-old/proposal.md', '# Old\n');
  w('openspec/changes/archive/2026-10-01-old/design.md', 'From note `knowledge/notes/2026-09-30-idea.md`.\n');
  w('knowledge/notes/2026-09-30-idea.md', '---\ntitle: Idea\n---\n\nI\n');
  w('knowledge/notes/2026-09-30-other.md', '---\ntitle: Other\n---\n\nO\n');
  const k = readKnowledge(d);
  assert.equal(k.dir, 'knowledge');
  assert.deepEqual(k.changes.find(c => c.name === 'gift-cards'), { name: 'gift-cards', archived: false, link: { path: 'knowledge/prds/gift-cards.md', commit: c1 } });
  assert.deepEqual(k.changes.find(c => c.name === 'old'), { name: 'old', archived: true, link: null });
  const since = gitChangedSince(d);
  assert.equal(since('knowledge/prds/gift-cards.md', c1), false);
  w('knowledge/prds/gift-cards.md', fs.readFileSync(path.join(d, 'knowledge/prds/gift-cards.md'), 'utf8') + 'edit\n');
  assert.equal(since('knowledge/prds/gift-cards.md', c1), true);
  g('commit', '-qam', 'two');
  assert.equal(since('knowledge/prds/gift-cards.md', c1), true);
  assert.equal(since('knowledge/prds/gift-cards.md', 'deadbeef'), null);
});

test('followups 4.3: two Ready PRDs on a real repo -> the newer one is named, the other listed', async () => {
  const fs = await import('node:fs'); const os = await import('node:os'); const path = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const { readKnowledge } = await import('../../plugins/kit/scripts/next.mjs');
  const d = tmpDir('kit-next-order-');
  const w = (rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
  const ready = '---\ntitle: T\nstatus: Ready\nsources: []\n---\n';
  w('knowledge/prds/alpha.md', ready);
  w('knowledge/prds/zulu.md', ready);
  spawnSync('git', ['init', '-q'], { cwd: d });
  spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', 'add', '.'], { cwd: d });
  spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'old'], { cwd: d, env: { ...process.env, GIT_COMMITTER_DATE: '2020-01-01T00:00:00Z', GIT_AUTHOR_DATE: '2020-01-01T00:00:00Z' } });
  fs.appendFileSync(path.join(d, 'knowledge/prds/zulu.md'), '\nedited today\n');
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map: kmap, knowledge: readKnowledge(d) });
  assert.equal(s.prd, 'knowledge/prds/zulu.md');
  assert.deepEqual(s.otherReady, ['alpha']);
});

test('quality-gates 5.3: tasks done -> verify owner; pass -> close; fail -> verify again', () => {
  const reg = { phases: ['verify', 'close'], tools: [
    { name: 'openspec', status: 'adopted', phases: ['verify', 'close'], overlaps: ['kit'], skills: { verify: 'openspec validate', close: '/openspec-archive-change' } },
    { name: 'kit', status: 'adopted', phases: ['verify'], skills: { verify: '/kit:verify' } },
  ] };
  const m = laneMap(reg);
  const base = { openspec: { root: {}, changes: [change('add-x', 5, 5)] }, statusOf: () => ({ isPlanningComplete: true }), map: m };
  const none = suggest({ ...base, verifyOf: () => 'missing' });
  assert.equal(none.use, '/kit:verify');
  assert.equal(none.then, '/openspec-archive-change');
  const ok = suggest({ ...base, verifyOf: () => 'pass' });
  assert.equal(ok.use, '/openspec-archive-change');
  assert.match(ok.reason, /verify passed: close the change/);
  const bad = suggest({ ...base, verifyOf: () => 'fail' });
  assert.equal(bad.use, '/kit:verify');
  assert.match(bad.reason, /Verify failed for "add-x"/);
  // faster-verify loose end: a run that never finished is named, not shown as a failure
  const stopped = suggest({ ...base, verifyOf: () => 'running' });
  assert.equal(stopped.use, '/kit:verify');
  assert.match(stopped.reason, /verify for "add-x" didn't finish \(it was stopped, or it's still running\): run verify again/);
});

test('quality-gates 5.3 fix: a change openspec reports as "complete" (all tasks ticked) is still active', () => {
  const c = { ...change('add-x', 3, 3), status: 'complete' };
  const s = suggest({ openspec: { root: {}, changes: [c] }, statusOf: () => ({ isPlanningComplete: true }), map, verifyOf: () => 'missing' });
  assert.equal(s.phase, 'verify');
  assert.equal(s.change, 'add-x');
});

// build-readiness 5.3
const regReady = { ...registry, phases: ['brainstorm', 'artifacts', 'plan', 'ready', 'build', 'verify', 'close'],
  tools: [...registry.tools, { name: 'kit', status: 'adopted', phases: ['ready'], skills: { ready: '/kit:ready' } }] };
const mapReady = laneMap(regReady);
const planned = () => ({ isPlanningComplete: true });

test('build-readiness 5.3: planning complete, no task checked, no readiness check -> /kit:ready, then apply', () => {
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 0, 8)] }, statusOf: planned, map: mapReady, decisionsOf: () => ({ exists: false, open: 0, oldest: null, readyAt: null }) });
  assert.equal(s.phase, 'ready');
  assert.equal(s.use, '/kit:ready');
  assert.equal(s.then, '/openspec-apply-change');
  assert.match(s.reason, /warns, never blocks/);
});

test('build-readiness 5.3: build once readyAt is set, or a task is checked', () => {
  const ran = suggest({ openspec: { root: {}, changes: [change('add-x', 0, 8)] }, statusOf: planned, map: mapReady, decisionsOf: () => ({ exists: true, open: 0, oldest: null, readyAt: { date: '2026-10-12' } }) });
  assert.equal(ran.phase, 'build');
  const started = suggest({ openspec: { root: {}, changes: [change('add-x', 1, 8)] }, statusOf: planned, map: mapReady });
  assert.equal(started.phase, 'build');
  const oldRegistry = suggest({ openspec: { root: {}, changes: [change('add-x', 0, 8)] }, statusOf: planned, map });
  assert.equal(oldRegistry.phase, 'build', 'no ready owner in the lane map -> unchanged behavior');
});

test('build-readiness 5.3: open decisions add a line to any suggestion; absent at zero', () => {
  const dec = open => () => ({ exists: true, open, oldest: '2026-10-12', readyAt: { date: '2026-10-12' } });
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 2, 8)] }, statusOf: planned, map: mapReady, decisionsOf: dec(2) });
  assert.equal(s.open, '2 decisions still open since 2026-10-12');
  assert.match(format(s), /open:  2 decisions still open since 2026-10-12/);
  const v = suggest({ openspec: { root: {}, changes: [change('add-x', 8, 8)] }, statusOf: planned, map: mapReady, decisionsOf: dec(1), verifyOf: () => 'missing' });
  assert.equal(v.phase, 'verify');
  assert.equal(v.open, '1 decision still open since 2026-10-12');
  assert.equal(suggest({ openspec: { root: {}, changes: [change('add-x', 2, 8)] }, statusOf: planned, map: mapReady, decisionsOf: dec(0) }).open, undefined);
});

test('build-readiness 5.3: applyRequires done = planning complete, even with an optional design unwritten', () => {
  const st = () => ({ isPlanningComplete: false, applyRequires: ['tasks'], artifacts: [{ id: 'proposal', status: 'done' }, { id: 'specs', status: 'done' }, { id: 'design', status: 'ready' }, { id: 'tasks', status: 'done' }] });
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 2, 8)] }, statusOf: st, map });
  assert.equal(s.phase, 'build');
});

// verify C1: OpenSpec's applyRequires plus the files check
test('applyRequires done but the files check says specs are missing -> still planning, next artifact specs', () => {
  const statusOf = () => ({ applyRequires: ['tasks'], artifacts: [{ id: 'proposal', status: 'done' }, { id: 'tasks', status: 'done' }], files: { complete: false, nextArtifact: 'specs' } });
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 0, 8)] }, statusOf, map: mapReady });
  assert.equal(s.phase, 'plan');
  assert.equal(s.nextArtifact, 'specs');
  const ok = () => ({ applyRequires: ['tasks'], artifacts: [{ id: 'tasks', status: 'done' }, { id: 'design', status: 'ready' }], files: { complete: true, nextArtifact: null } });
  assert.equal(suggest({ openspec: { root: {}, changes: [change('add-x', 0, 8)] }, statusOf: ok, map: mapReady }).phase, 'ready');
});

// build-readiness 6.2: PRD open questions put off for later ride along as a reminder
import { questionsLine } from '../../plugins/kit/scripts/next.mjs';
test('6.2: a Draft PRD with open questions adds a reminder to any suggestion; Ready or none -> no line', () => {
  const k = K({ prds: [P('sidebar', 'Draft', { openQuestions: 4 }), P('old', 'Review', { openQuestions: 1 }), P('done', 'Ready', { openQuestions: 2 })] });
  assert.equal(questionsLine(k), 'PRD "sidebar" has 4 open question(s) to answer before Ready (/kit:prd); 1 more PRD(s) with open questions');
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: k });
  assert.equal(s.questions, questionsLine(k));
  assert.match(format(s), /\n  later: PRD "sidebar" has 4 open question/);
  assert.equal(questionsLine(K({ prds: [P('a', 'Draft', { openQuestions: 0 }), P('b', 'Ready', { openQuestions: 3 })] })), null);
  assert.equal(suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: K() }).questions, undefined);
});

// kit-docs 5.2: stale docs page reminder (never the next step)
import { docsLine } from '../../plugins/kit/scripts/next.mjs';
import { tmpDir } from '../../tools/test-root.mjs';
test('kit-docs: a stale docs page adds a reminder line; no page -> none; the step is unchanged', () => {
  assert.equal(docsLine({ exists: true, stale: true }), 'docs page is older than the last archive; run /kit:docs');
  assert.equal(docsLine({ exists: true, stale: false }), null);
  assert.equal(docsLine({ exists: false, stale: false }), null);
  assert.equal(docsLine(null), null);
  const line = docsLine({ exists: true, stale: true });
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map, docs: line });
  assert.equal(s.phase, 'status');
  assert.equal(s.docs, line);
  assert.match(format(s), /\n  docs:  docs page is older than the last archive; run \/kit:docs/);
  assert.equal(suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map }).docs, undefined);
});

// openspec-2-migration D8, D10 (spec: skill-routing "Reminder for old OpenSpec skills")
import { openspecLayout, oldSkillsLine } from '../../plugins/kit/scripts/next.mjs';
import fs from 'node:fs';
import path from 'node:path';
// A file's content: 1.x skills carry `generatedBy` (stamp: true); 2.x skills and command files don't.
const layoutDir = (files, { stamp = false } = {}) => {
  const d = tmpDir('kit-next-layout-');
  for (const f of files) {
    fs.mkdirSync(path.join(d, path.dirname(f)), { recursive: true });
    fs.writeFileSync(path.join(d, f), stamp && /openspec-[^/]+\/SKILL\.md$/.test(f) ? '---\nmetadata:\n  generatedBy: "1.14.3"\n---\n' : '---\n---\n');
  }
  return d;
};

test('skill-routing: Project on 1.x skills gets one reminder line; the step is unchanged', () => {
  const old = openspecLayout(layoutDir(['.claude/commands/opsx/propose.md', '.claude/skills/openspec-propose/SKILL.md']));
  const line = oldSkillsLine(old);
  assert.match(line, /OpenSpec 1\.x skills[\s\S]*finish open OpenSpec changes first, then re-sync with \/kit:start/);
  assert.match(oldSkillsLine(openspecLayout(layoutDir(['.claude/skills/openspec-propose/SKILL.md'], { stamp: true }))), /re-sync/, '1.x-stamped skills, no command files');
  // verify (spec review): an empty opsx/ folder is not 1.x command files
  const empty = layoutDir(['.claude/skills/openspec-propose/SKILL.md']);
  fs.mkdirSync(path.join(empty, '.claude', 'commands', 'opsx'), { recursive: true });
  assert.equal(oldSkillsLine(openspecLayout(empty)), null);
  const plain = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map });
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map, oldSkills: line });
  assert.equal(s.use, plain.use);
  assert.equal(s.reason, plain.reason);
  assert.match(format(s), /\n  openspec: this project still has OpenSpec 1\.x skills/);
});

test('skill-routing: Project on 2.x skills gets no reminder', () => {
  assert.equal(oldSkillsLine(openspecLayout(layoutDir(['.claude/skills/openspec/SKILL.md', '.claude/skills/openspec-propose/SKILL.md']))), null);
  // verify (code review): a 2.x profile without the router skill is still 2.x (no generatedBy stamp)
  assert.equal(oldSkillsLine(openspecLayout(layoutDir(['.claude/skills/openspec-propose/SKILL.md']))), null);
  assert.equal(oldSkillsLine(openspecLayout(layoutDir([]))), null, 'no OpenSpec skills at all');
  assert.equal(suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map }).oldSkills, undefined);
});

// kit-followups 2.3: a Ready PRD waits while a change is active
test('Ready PRD waits for the active change: suggestion stays on the change, with a waiting line', () => {
  const allDone = status([['proposal', 'done'], ['specs', 'done'], ['design', 'done'], ['tasks', 'done']]);
  const s = suggest({ openspec: { root: {}, changes: [change('acme-canvas', 2, 5)] }, statusOf: allDone, map: kmap, knowledge: K({ prds: [P('gift-cards', 'Ready')] }) });
  assert.equal(s.use, '/openspec-apply-change');
  assert.equal(s.change, 'acme-canvas');
  assert.match(s.waiting, /PRD gift-cards is Ready; it waits until acme-canvas is done/);
  assert.match(format(s), /PRD gift-cards is Ready; it waits until acme-canvas is done/);
});

// kit-followups 4.3: decisions left open in archived changes ride along, never replacing the step
test('archived open decisions add one line; the suggested step is unchanged', () => {
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map, archived: { open: 2, oldest: '2026-10-12', changes: ['acme-canvas'] } });
  assert.match(s.reason, /^Nothing open\. 2 items left for later/);
  assert.match(s.archived, /^2 decisions still open in archived changes \(acme-canvas\)/);
  assert.match(format(s), /2 decisions still open in archived changes/);
  assert.equal(suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map }).archived, undefined);
});

// ---------- kit-status verify C1-C3 ----------

test('verify C1: with --change B, a PRD step about change A does not win', () => {
  const openspec = { root: {}, changes: [change('a', 1, 5, '2026-10-02T00:00:00Z'), change('b', 1, 5, '2026-10-01T00:00:00Z')] };
  const knowledge = K({ prds: [P('pa', 'Building', { change: 'a' })], changes: [{ name: 'a', archived: false, link: { path: 'knowledge/prds/pa.md', commit: 'abc1234' } }] });
  const changedSince = () => true;
  const unnamed = suggest({ openspec, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge, changedSince });
  assert.equal(unnamed.change, 'a', 'PRD changed since planning: review a');
  const s = suggest({ openspec, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge, changedSince, change: 'b' });
  assert.equal(s.change, 'b');
  assert.equal(s.use, '/openspec-apply-change');
});

test('verify C2: the waiting reminder names the picked change', () => {
  const openspec = { root: {}, changes: [change('a', 1, 5, '2026-10-02T00:00:00Z'), change('b', 1, 5, '2026-10-01T00:00:00Z')] };
  const s = suggest({ openspec, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge: K({ prds: [P('gift', 'Ready')] }), change: 'b' });
  assert.match(s.waiting, /until b is done/);
});

test('verify C3: --change with nothing active -> "Nothing open", not an empty choice', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map, change: 'foo' });
  assert.equal(s.use, '/kit:status');
  assert.equal(s.choose, undefined);
});

// ---------- loose-ends 3.2 (spec skill-routing "Next-step suggestion") ----------
const L = (id, kind, extra = {}) => ({ id, text: `t ${id}`, kind, state: 'open', blocks: null, ...extra });

test('loose ends count in "Nothing open" (accepted excluded)', () => {
  const loose = [L('L1', 'check'), L('L2', 'idea'), L('L3', 'cleanup'), L('L4', 'accepted'), L('L5', 'idea', { state: 'done' })];
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, loose });
  assert.equal(s.reason, "Nothing open. 3 items left for later (3 loose ends). Run /kit:status to see what's next, or /kit:roadmap to change the order.");
});

test('a loose end blocking the change rides along as a reminder; the step is unchanged', () => {
  const loose = [L('L3', 'check', { text: 'Check paste from Word', blocks: 'tables-in-notes' }), L('L4', 'check', { blocks: 'other' })];
  const s = suggest({ openspec: { root: {}, changes: [change('tables-in-notes', 2, 5)] }, statusOf: () => ({ isPlanningComplete: true }), map, loose });
  assert.equal(s.use, '/openspec-apply-change');
  assert.deepEqual(s.blocked, ['L3 Check paste from Word']);
  assert.match(format(s), /\n  blocked by: L3 Check paste from Word \(\/kit:loose-ends\)/);
});

// ---------- loose-ends verify C2 ----------
test('verify C2: an unreadable loose-ends.md is a warning in next, not silence', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map, looseWarning: "knowledge/loose-ends.md exists but its data can't be read" });
  assert.match(format(s), /WARNING knowledge\/loose-ends\.md exists but its data can't be read/);
});

// ---------- explore-stage 2.1 (spec skill-routing "Next-step suggestion") ----------
import { outsideChange } from '../../plugins/kit/scripts/next.mjs';
const xmap = laneMap({
  phases: ['capture', 'prd', 'roadmap', ...registry.phases],
  tools: [...registry.tools, { name: 'kit', status: 'adopted', phases: ['capture', 'prd', 'roadmap'], skills: { capture: '/kit:capture', prd: '/kit:prd', roadmap: '/kit:roadmap' } }],
});
const rec = (slug, questions = [], prd = null) => ({ slug, title: slug.replace(/-/g, ' '), file: `explore/${slug}.md`, questions, prd, state: prd ? 'in-prd' : questions.length ? 'exploring' : 'ready-for-prd' });
const RM = (rows, current, next = null) => ({ exists: true, current, next, rows });
const row = (id, title, status, left, total = left.length + 1) => ({ id, title, status, total, done: total - left.length, left: left.map((text, i) => ({ n: i + 2, text })) });

test('explore with open questions -> /openspec-explore naming them', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map: xmap, explores: [rec('kit-status', [{ id: 'Q1', text: 'one command or two' }, { id: 'Q2', text: 'status vs roadmap report' }])] });
  assert.equal(s.use, '/openspec-explore');
  assert.match(s.reason, /Explore "kit status" still has open questions: Q1 one command or two; Q2 status vs roadmap report/);
  assert.match(format(s), /record: explore\/kit-status\.md/);
});

test('explore ready for a PRD -> /kit:prd naming it; an explore in a PRD is not open', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map: xmap, explores: [rec('kit-status'), rec('old', [], 'prds/old.md')] });
  assert.equal(s.use, '/kit:prd');
  assert.match(s.reason, /Explore "kit status" has no open questions: write the PRD from it/);
});

test('several open explores -> choose; --explore picks one', () => {
  const explores = [rec('a-one', [{ id: 'Q1', text: 'x' }]), rec('b-two')];
  const s = suggest({ openspec: os0, statusOf: () => null, map: xmap, explores });
  assert.equal(s.phase, 'choose');
  assert.deepEqual(s.choose, ['a-one', 'b-two']);
  assert.equal(suggest({ openspec: os0, statusOf: () => null, map: xmap, explores, explore: 'b-two' }).use, '/kit:prd');
});

test('an active change wins over open explores', () => {
  const s = suggest({ openspec: { root: {}, changes: [change('add-x', 1, 4)] }, statusOf: () => ({ isPlanningComplete: true }), map: xmap, explores: [rec('kit-status')] });
  assert.equal(s.use, '/openspec-apply-change');
});

test('nothing in a flow, roadmap -> the next open task; start with /openspec-explore', () => {
  const roadmap = RM([row('M12a', 'Kit workflow', 'active', ['/kit:next offers explore or PRD'], 4)], 'M12a');
  const s = suggest({ openspec: os0, statusOf: () => null, map: xmap, roadmap });
  assert.equal(s.use, '/openspec-explore');
  assert.match(s.reason, /^Next on the roadmap: M12a T2 \/kit:next offers explore or PRD \(Kit workflow\)\. Start with \/openspec-explore\./);
});

test('current milestone all done -> says so, names the next one, points to /kit:roadmap; writes nothing', () => {
  const roadmap = RM([row('M12a', 'Kit workflow', 'active', [], 4), row('M12', 'Acme proof', 'planned', ['x'])], 'M12a', 'M12');
  const s = outsideChange({ map: xmap, roadmap, leftover: { total: 0 } });
  assert.equal(s.use, '/kit:roadmap');
  assert.equal(s.reason, 'M12a Kit workflow is done. Next: M12 Acme proof. Mark M12a done with /kit:roadmap, then start with /openspec-explore.');
});

test('L17: reasons name the lane owner from the lane map, not hard-coded commands', () => {
  const ymap = laneMap({
    phases: ['capture', 'prd', 'roadmap', ...registry.phases],
    tools: [
      ...registry.tools.map(t => (t.name === 'openspec' ? { ...t, phases: t.phases.filter(p => p !== 'brainstorm') } : t)),
      { name: 'kit', status: 'adopted', phases: ['capture', 'prd', 'roadmap'], skills: { capture: '/kit:capture', prd: '/kit:prd', roadmap: '/kit:plan-order' } },
      { name: 'thinker', status: 'adopted', phases: ['brainstorm'], skills: { brainstorm: '/thinker:explore' } },
    ],
  });
  const next = outsideChange({ map: ymap, roadmap: RM([row('M1', 'One', 'active', ['x'], 2)], 'M1') });
  assert.match(next.reason, /Start with \/thinker:explore\./);
  assert.doesNotMatch(next.reason, /\/openspec-explore/);
  const done = outsideChange({ map: ymap, roadmap: RM([row('M1', 'One', 'active', [], 2), row('M2', 'Two', 'planned', ['y'])], 'M1', 'M2') });
  assert.match(done.reason, /Mark M1 done with \/kit:plan-order, then start with \/thinker:explore\./);
});

test('new project: /kit:capture, and the reason names /openspec-explore (spec "Empty project after setup")', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map: xmap, knowledge: K({}) });
  assert.equal(s.use, '/kit:capture');
  assert.equal(s.reason, 'Nothing here yet. Start with /kit:capture to save ideas and notes, or /openspec-explore to explore an idea you already have.');
  // Open loose ends are counted on a new project too (S4).
  const withLoose = suggest({ openspec: os0, statusOf: () => null, map: xmap, knowledge: K({}), loose: [L('L1', 'idea')] });
  assert.equal(withLoose.reason, 'Nothing here yet. 1 item left for later (1 loose end). Start with /kit:capture to save ideas and notes, or /openspec-explore to explore an idea you already have.');
  // Without a knowledge folder the project isn't one the kit set up: the suggestion stays as before.
  assert.equal(suggest({ openspec: os0, statusOf: () => null, map: xmap, knowledge: null }).use, '/kit:status');
});

test('project with history: "Nothing open" as before (spec "Project with history")', () => {
  const k = K({ changes: [{ name: 'gift-cards', archived: true, link: null, notes: [] }] });
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: k });
  assert.equal(s.use, '/kit:status');
  assert.match(s.reason, /^Nothing open\./);
  // A note, a PRD or an explore record also count as history.
  assert.equal(suggest({ openspec: os0, statusOf: () => null, map: xmap, knowledge: K({ notes: [{ path: 'notes/a.md' }] }) }).use, '/kit:status');
});

test('C1: an active milestone whose every task is dropped is reported as done', () => {
  const allDropped = { id: 'M5', title: 'Five', status: 'active', total: 0, done: 0, dropped: 2, left: [] };
  const s = outsideChange({ map: xmap, roadmap: RM([allDropped, row('M6', 'Six', 'planned', ['x'])], 'M5', 'M6') });
  assert.equal(s.use, '/kit:roadmap');
  assert.match(s.reason, /^M5 Five is done\. Next: M6 Six\./);
});

test('C9: a lane owner without a command is left out, never named by its bare tool name', () => {
  const zmap = laneMap({
    phases: ['roadmap', ...registry.phases],
    tools: [...registry.tools.map(t => (t.name === 'openspec' ? { ...t, phases: t.phases.filter(p => p !== 'brainstorm') } : t)),
      { name: 'kit', status: 'adopted', phases: ['roadmap'], skills: { roadmap: '/kit:roadmap' } },
      { name: 'plainTool', status: 'adopted', phases: ['brainstorm'] }],
  });
  const s = outsideChange({ map: zmap, roadmap: RM([row('M1', 'One', 'active', ['x'], 2)], 'M1') });
  assert.doesNotMatch(s.reason, /plainTool/);
  assert.doesNotMatch(s.reason, /Start with/);
});

test('nothing in a flow and no roadmap -> "Nothing open" (status)', () => {
  assert.equal(outsideChange({ map, roadmap: null }).use, '/kit:status');
});

// ---------- explore-stage verify C1, C6 ----------
test('verify C6: --explore with an unknown name says so, even with one open explore', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map: xmap, explores: [rec('kit-status')], explore: 'board-phon' });
  assert.equal(s.phase, 'choose');
  assert.match(s.reason, /No open explore named "board-phon"/);
});

test('verify C1: an unreadable record is a warning and never counts as open', () => {
  const s = suggest({ openspec: os0, statusOf: () => null, map: xmap, explores: [{ slug: 'bad', state: 'unreadable', error: "explore/bad.md can't be read: x", questions: [] }, rec('good')] });
  assert.equal(s.use, '/kit:prd');
  assert.match(format(s), /WARNING explore\/bad\.md can't be read/);
});

// ---------- prd-parts 3.3 (spec: skill-routing "Next-step suggestion with PRD parts", "PRD changed checked per part and parent") ----------

const PARENT = (status, parts, extra = {}) => P('acme-v1', status, { name: 'acme-v1', partOf: null, parts, ...extra });
const PART = (part, status, extra = {}) => ({ ...P(part, status), path: `prds/acme-v1/${part}.md`, name: `acme-v1/${part}`, partOf: 'acme-v1', parts: [], ...extra });
const partLink = (part, commit = '1a2b3c4', parentCommit = '5d6e7f8') => ({ path: `knowledge/prds/acme-v1/${part}.md`, commit, ...(parentCommit ? { parent: { path: 'knowledge/prds/acme-v1.md', commit: parentCommit } } : {}) });

test('prd-parts: a Ready part is proposed by name; its Ready parent never is', () => {
  const k = K({ prds: [PARENT('Ready', ['acme-v1/part-b']), PART('part-b', 'Ready')] });
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: k });
  assert.equal(s.use, '/openspec-propose');
  assert.equal(s.prd, 'knowledge/prds/acme-v1/part-b.md');
  assert.match(s.reason, /"acme-v1\/part-b" is Ready/);
  assert.equal(s.otherReady, undefined);
});

test('prd-parts: a Ready part waits for the active change', () => {
  const k = K({ prds: [PARENT('Building', ['acme-v1/part-a', 'acme-v1/part-b']), PART('part-a', 'Building', { change: 'acme-part-a' }), PART('part-b', 'Ready')],
    changes: [{ name: 'acme-part-a', archived: false, link: partLink('part-a') }] });
  const s = suggest({ openspec: { root: {}, changes: [change('acme-part-a', 1, 5)] }, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge: k, changedSince: () => false });
  assert.equal(s.phase, 'build');
  assert.match(s.waiting, /PRD acme-v1\/part-b is Ready; it waits until acme-part-a is done/);
});

test('prd-parts: Dropped PRDs and parts never lead to a suggestion', () => {
  const k = K({ prds: [P('old', 'Dropped'), PARENT('Ready', ['acme-v1/part-c']), PART('part-c', 'Dropped')] });
  const s = suggest({ openspec: os0, statusOf: () => null, map: kmap, knowledge: k });
  assert.notEqual(s.use, '/openspec-propose');
  assert.doesNotMatch(JSON.stringify(s), /part-c|"old"/);
});

const building = (changedSince) => {
  const k = K({ prds: [PARENT('Building', ['acme-v1/part-a', 'acme-v1/part-b']), PART('part-a', 'Building', { change: 'acme-part-a' }), PART('part-b', 'Draft')],
    changes: [{ name: 'acme-part-a', archived: false, link: partLink('part-a') }] });
  return suggest({ openspec: { root: {}, changes: [change('acme-part-a', 1, 5)] }, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge: k, changedSince });
};

test('prd-parts: an edit to another part gives no "PRD changed" suggestion', () => {
  const seen = [];
  const s = building((p, c) => { seen.push([p, c]); return p.endsWith('part-b.md'); });
  assert.equal(s.phase, 'build');
  assert.deepEqual(seen, [['knowledge/prds/acme-v1/part-a.md', '1a2b3c4'], ['knowledge/prds/acme-v1.md', '5d6e7f8']]);
});

test('prd-parts: the parent edited -> review, naming the parent', () => {
  const s = building(p => p === 'knowledge/prds/acme-v1.md');
  assert.equal(s.phase, 'plan');
  assert.equal(s.change, 'acme-part-a');
  assert.match(s.reason, /Parent PRD "acme-v1" changed after change "acme-part-a" was planned \(at 5d6e7f8\)/);
});

test('prd-parts: the own part edited -> review, naming the part', () => {
  const s = building(p => p.endsWith('part-a.md'));
  assert.equal(s.phase, 'plan');
  assert.match(s.reason, /PRD "acme-v1\/part-a" changed after change "acme-part-a" was planned/);
});

test('prd-parts verify: the part uncommitted, the parent edited -> still names the parent', () => {
  const k = K({ prds: [PARENT('Building', ['acme-v1/part-a']), PART('part-a', 'Building', { change: 'acme-part-a' })],
    changes: [{ name: 'acme-part-a', archived: false, link: partLink('part-a', 'uncommitted') }] });
  const s = suggest({ openspec: { root: {}, changes: [change('acme-part-a', 1, 5)] }, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge: k, changedSince: p => p === 'knowledge/prds/acme-v1.md' });
  assert.equal(s.phase, 'plan');
  assert.match(s.reason, /Parent PRD "acme-v1" changed/);
});

test('prd-parts D1: the parent check leaves the Parts section out; the part check does not', () => {
  const calls = [];
  building((p, c, opts) => { calls.push([p, opts?.ignoreSection ?? null]); return false; });
  assert.deepEqual(calls, [['knowledge/prds/acme-v1/part-a.md', null], ['knowledge/prds/acme-v1.md', 'Parts']]);
});

test('prd-parts D1: gitChangedSince with ignoreSection on a real repo: a Parts row is no change, a goals edit is', async () => {
  const fs = await import('node:fs'); const path = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const { gitChangedSince } = await import('../../plugins/kit/scripts/next.mjs');
  const d = tmpDir('kit-next-d1-');
  const f = 'knowledge/prds/acme-v1.md';
  const w = t => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); };
  const g = (...a) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: d, encoding: 'utf8' });
  const base = '---\ntitle: Acme v1\nstatus: Building\n---\n\n## Goals\n\nShip it.\n\n## Parts\n\n| Part | Title |\n|---|---|\n| acme-v1/part-a | Part A |\n\n## Open questions\n\n-\n';
  w(base); g('init', '-q'); g('add', '.'); g('commit', '-qm', 'one');
  const c1 = g('rev-parse', '--short', 'HEAD').stdout.trim();
  const since = gitChangedSince(d);
  w(base.replace('| acme-v1/part-a | Part A |\n', '| acme-v1/part-a | Part A |\n| acme-v1/part-b | Part B |\n'));
  g('commit', '-qam', 'two');
  assert.equal(since(f, c1, { ignoreSection: 'Parts' }), false);
  assert.equal(since(f, c1), true);
  w(base.replace('Ship it.', 'Ship it by June.'));
  assert.equal(since(f, c1, { ignoreSection: 'Parts' }), true);
  assert.equal(since(f, 'deadbeef', { ignoreSection: 'Parts' }), null);
});

test('rc.2 feedback: the parent check works when the project sits in a subfolder of the repo', async () => {
  const fs = await import('node:fs'); const path = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const { gitChangedSince } = await import('../../plugins/kit/scripts/next.mjs');
  const repo = tmpDir('kit-next-sub-');
  const d = path.join(repo, 'app');
  const f = 'knowledge/prds/acme-v1.md';
  const w = t => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); };
  const g = (...a) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: repo, encoding: 'utf8' });
  const base = '---\ntitle: Acme v1\nstatus: Building\n---\n\n## Goals\n\nShip it.\n\n## Parts\n\n| Part | Title |\n|---|---|\n| acme-v1/part-a | Part A |\n';
  w(base); g('init', '-q'); g('add', '.'); g('commit', '-qm', 'one');
  const c1 = g('rev-parse', '--short', 'HEAD').stdout.trim();
  const since = gitChangedSince(d);
  assert.equal(since(f, c1, { ignoreSection: 'Parts' }), false);
  w(base.replace('Ship it.', 'Ship it by June.'));
  g('commit', '-qam', 'two');
  assert.equal(since(f, c1, { ignoreSection: 'Parts' }), true);
  // A file git can't show at that commit falls back to "has commits since".
  assert.equal(since('knowledge/prds/new.md', c1, { ignoreSection: 'Parts' }), false);
});

test('prd-parts: a proposal with no parent line is checked against the part only', () => {
  const k = K({ prds: [PARENT('Building', ['acme-v1/part-a']), PART('part-a', 'Building', { change: 'acme-part-a' })],
    changes: [{ name: 'acme-part-a', archived: false, link: partLink('part-a', '1a2b3c4', null) }] });
  const seen = [];
  suggest({ openspec: { root: {}, changes: [change('acme-part-a', 1, 5)] }, statusOf: () => ({ isPlanningComplete: true }), map: kmap, knowledge: k, changedSince: (p) => { seen.push(p); return false; } });
  assert.deepEqual(seen, ['knowledge/prds/acme-v1/part-a.md']);
});

// ---------- worktree-cleanup 2.1 (spec: skill-routing "Leftover worktree reminder") ----------
import { worktreeLine, worktreeState } from '../../plugins/kit/scripts/next.mjs';

test('worktree-cleanup: a worktree left after its change was archived gets one reminder line naming /kit:worktree', () => {
  const r = worktreeLine({ worktrees: [{ name: 'acme-part-a', branch: 'wt/acme-part-a' }], archived: ['acme-part-a'], reminded: [] });
  assert.deepEqual(r.names, ['acme-part-a']);
  assert.match(r.line, /\.claude\/worktrees\/acme-part-a is still here after change acme-part-a was archived/);
  assert.match(r.line, /remove it and its branch wt\/acme-part-a with `\/kit:worktree`, which never forces \(on your yes\)/);
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map, worktree: r.line });
  assert.equal(s.phase, 'status');
  assert.match(format(s), /\n  worktree: \.claude\/worktrees\/acme-part-a is still here/);
});

test('worktree-cleanup: shown once; an active change\'s worktree gets no line', () => {
  assert.equal(worktreeLine({ worktrees: [{ name: 'acme-part-a', branch: 'wt/acme-part-a' }], archived: ['acme-part-a'], reminded: ['acme-part-a'] }), null);
  assert.equal(worktreeLine({ worktrees: [{ name: 'acme-part-b', branch: 'wt/acme-part-b' }], archived: ['acme-part-a'], reminded: [] }), null);
  assert.equal(worktreeLine(), null);
});

test('worktree-cleanup verify S1: names with shell characters never reach the printed commands', () => {
  assert.equal(worktreeLine({ worktrees: [{ name: 'x;rm', branch: 'wt/x;rm' }], archived: ['x;rm'] }), null);
  const r = worktreeLine({ worktrees: [{ name: 'acme-part-a', branch: 'wt/a`b`' }], archived: ['acme-part-a'] });
  assert.match(r.line, /its branch wt\/acme-part-a with/);
  assert.doesNotMatch(r.line, /a`b`/);
});

test('worktree-cleanup: worktreeState on a real repo reads kit worktrees and archived changes, and remembers what it showed', async () => {
  const fs = await import('node:fs'); const path = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const d = tmpDir('kit-next-wt-');
  const g = (...a) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: d, encoding: 'utf8' });
  fs.mkdirSync(path.join(d, 'openspec/changes/archive/2026-11-01-acme-part-a'), { recursive: true });
  fs.writeFileSync(path.join(d, 'openspec/changes/archive/2026-11-01-acme-part-a/proposal.md'), '# P\n');
  g('init', '-q'); g('add', '.'); g('commit', '-qm', 'one');
  g('worktree', 'add', '-q', '.claude/worktrees/acme-part-a', '-b', 'wt/acme-part-a');
  g('worktree', 'add', '-q', path.join(path.dirname(d), `${path.basename(d)}-other`), '-b', 'other');
  const st = worktreeState(d);
  assert.deepEqual(st.worktrees, [{ name: 'acme-part-a', branch: 'wt/acme-part-a' }]);
  assert.ok(st.archived.includes('acme-part-a'));
  assert.deepEqual(st.reminded, []);
  const line = worktreeLine(st);
  assert.deepEqual(line.names, ['acme-part-a']);
  st.remember(line.names);
  assert.equal(worktreeLine(worktreeState(d)), null);
  // The list lives inside .git, so it is never committed.
  assert.equal(g('status', '--porcelain').stdout.includes('kit-worktree-reminders'), false);
  g('worktree', 'remove', '--force', path.join(path.dirname(d), `${path.basename(d)}-other`));
});

test('openspec/ folder but the program could not be run -> /kit:setup, not "set the project up" (health check 2026-12-18)', () => {
  const s = suggest({ openspec: { root: null, changes: [], unavailable: 'missing' }, statusOf: () => null, map });
  assert.equal(s.use, '/kit:setup');
  assert.match(s.reason, /couldn't be found/);
  const f = suggest({ openspec: { root: null, changes: [], unavailable: 'failed' }, statusOf: () => null, map });
  assert.equal(f.use, 'openspec list');
  assert.match(f.reason, /is installed, but its answer couldn't be read/);
});

import { healthDue } from '../../plugins/kit/scripts/next.mjs';
import fsH from 'node:fs';
import pathH from 'node:path';
import { tmpDir as tmpH } from '../../tools/test-root.mjs';

test('project-health: Old page', () => {
  const d = tmpH('kit-next-health-');
  fsH.mkdirSync(pathH.join(d, 'knowledge/health'), { recursive: true });
  fsH.writeFileSync(pathH.join(d, 'knowledge/health/2026-11-01.md'), '# H\n');
  const line = healthDue(d, new Date(2026, 11, 2));
  assert.match(line, /31 days ago \(2026-11-01\): \/kit:health/);
  assert.equal(healthDue(d, new Date(2026, 10, 30)), null); // 29 days: nothing yet
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map, health: line });
  assert.match(format(s), /health: the last health check was 31 days ago/);
});

test('project-health: Never run', () => {
  const d = tmpH('kit-next-health-');
  assert.equal(healthDue(d), null);
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map });
  assert.doesNotMatch(format(s), /health/);
});

// ---------- several-people 5.1 (spec project-status "Rebuild advice for a generated page in conflict"; D6) ----------
import { pageConflicts } from '../../plugins/kit/scripts/next.mjs';
import { spawnSync as spawnGit } from 'node:child_process';
import fsx from 'node:fs';
import pathx from 'node:path';
import { fileURLToPath as fup } from 'node:url';
import { tmpDir as tmpx } from '../../tools/test-root.mjs';

test('a generated page in conflict: next says to rebuild it with its command and mark it resolved, first', () => {
  const conflicts = pageConflicts(['src/a.ts', 'knowledge/docs/index.html'], 'knowledge');
  assert.deepEqual(conflicts.map(c => c.command), ['docs.mjs build']);
  const s = suggest({ openspec: { root: {}, changes: [{ name: 'a-change', status: 'in-progress', lastModified: '2026-12-01' }] }, statusOf: () => null, map, conflicts });
  assert.equal(s.use, 'docs.mjs build');
  assert.match(s.reason, /knowledge\/docs\/index\.html has a merge conflict.*rebuild it.*docs\.mjs build.*git add knowledge\/docs\/index\.html/);
  assert.deepEqual(pageConflicts(['knowledge/reports/index.html'], 'knowledge').map(c => c.command), ['report.mjs build']);
  assert.deepEqual(pageConflicts(['src/a.ts'], 'knowledge'), []);
});

test('CLI: a real merge conflict in the docs page leads next to the rebuild', { skip: !spawnGit('git', ['--version']).stdout }, () => {
  const d = tmpx('kit-next-conflict-');
  const g = (...a) => spawnGit('git', a, { cwd: d, encoding: 'utf8' });
  fsx.mkdirSync(pathx.join(d, 'knowledge', 'docs'), { recursive: true });
  fsx.mkdirSync(pathx.join(d, 'openspec', 'changes'), { recursive: true });
  const page = pathx.join(d, 'knowledge', 'docs', 'index.html');
  fsx.writeFileSync(page, '<p>base</p>\n');
  g('init', '-q', '-b', 'main'); g('config', 'user.email', 'test@example.com'); g('config', 'user.name', 'Test'); g('config', 'core.autocrlf', 'false');
  g('add', '-A'); g('commit', '-q', '-m', 'base');
  g('checkout', '-q', '-b', 'b'); fsx.writeFileSync(page, '<p>from b</p>\n'); g('commit', '-q', '-am', 'b');
  g('checkout', '-q', 'main'); fsx.writeFileSync(page, '<p>from main</p>\n'); g('commit', '-q', '-am', 'main');
  assert.notEqual(g('merge', '-q', '--no-edit', 'b').status, 0);
  const out = spawnGit(process.execPath, [fup(new URL('../../plugins/kit/scripts/next.mjs', import.meta.url)), '--dir', d, '--json'], { encoding: 'utf8' }).stdout;
  assert.equal(JSON.parse(out).use, 'docs.mjs build', out);
});

test('group 5 review: knowledge at the project root, a reports page in a docs project, the track kept', () => {
  assert.deepEqual(pageConflicts(['docs/index.html'], '.').map(c => c.file), ['docs/index.html']);
  assert.deepEqual(pageConflicts(['docs/index.html'], '').map(c => c.file), ['docs/index.html']);
  const r = pageConflicts(['knowledge/reports/index.html'], 'knowledge', { hasDocs: true });
  assert.equal(r[0].command, 'docs.mjs build');
  const s = suggest({ openspec: { root: {}, changes: [] }, statusOf: () => null, map, conflicts: r, track: { id: 'M2', title: 'Board', kind: 'milestone', source: 'remembered', changes: [] } });
  assert.match(s.reason, /knowledge\/reports\/index\.html has a merge conflict.*docs\.mjs build.*The docs page holds the reports now, so the build removes this page/);
  assert.equal(s.track?.id, 'M2');
});

// ---------- offer-close-after-archive 2.2, 2.3 (spec: skill-routing "Close before the next item", "A no to closing is remembered") ----------

const fmap = laneMap({
  phases: ['brainstorm', 'prd', 'artifacts', 'build', 'close', 'finish', 'status', 'roadmap'],
  tools: [
    { name: 'openspec', status: 'adopted', phases: ['brainstorm', 'artifacts', 'build', 'close'], skills: { brainstorm: '/openspec-explore', artifacts: '/openspec-propose', build: '/openspec-apply-change', close: '/openspec-archive-change' } },
    { name: 'kit', status: 'adopted', phases: ['prd', 'finish', 'status', 'roadmap'], skills: { prd: '/kit:prd', finish: '/kit:close', status: '/kit:status', roadmap: '/kit:roadmap' } },
  ],
});
const U = (extra = {}) => ({ change: 'add-x', folder: '2026-12-27-add-x', left: ['commit'], declined: false, milestones: [], ...extra });
const m14 = { exists: true, current: 'M14', next: null, rows: [{ id: 'M14', title: 'Outside test', status: 'active', total: 2, left: [{ n: 1, text: 'Two friends install' }, { n: 2, text: 'Fixes' }] }] };
const inWt = extra => U({ elsewhere: true, left: ['merge', 'worktree'], ...extra });
const nx = extra => suggest({ openspec: os0, statusOf: () => ({ isPlanningComplete: true }), map: fmap, roadmap: m14, ...extra });

test('skill-routing: Close comes before the roadmap, and what comes after is named', () => {
  const s = nx({ unclosed: U({ left: ['commit', 'worktree'] }) });
  assert.equal(s.phase, 'finish');
  assert.equal(s.use, '/kit:close add-x');
  assert.equal(s.reason, 'add-x was archived but isn\'t closed yet. Left: commit its files, remove its worktree.');
  assert.match(s.after, /M14 T1 Two friends install/);
  assert.equal(s.milestone, undefined);
  assert.match(format(s), /^Next: \/kit:close add-x\n[\s\S]*\n  after: Next on the roadmap: M14 T1/);
});

test('skill-routing: Close comes before the PRD question', () => {
  const knowledge = K({ prds: [P('add-x', 'Building', { change: 'add-x' })], changes: [{ name: 'add-x', archived: true, link: null }] });
  assert.equal(nx({ knowledge }).use, '/kit:prd');
  const s = nx({ knowledge, unclosed: U() });
  assert.equal(s.use, '/kit:close add-x');
  assert.equal(s.prd, undefined);
  assert.match(s.after, /is PRD "add-x" done/);
});

test('skill-routing: Another change is under way - its step, with one line about the unclosed change', () => {
  const s = nx({ openspec: { root: {}, changes: [change('add-y', 1, 3)] }, unclosed: U() });
  assert.equal(s.use, '/openspec-apply-change');
  assert.equal(s.unclosed, 'add-x is archived but not closed yet. Left: commit its files. Close it with /kit:close add-x');
  assert.match(format(s), /\n  close: add-x is archived but not closed yet/);
});

test('skill-routing: Archived in its worktree, still active in the main checkout - not offered as an active change', () => {
  const openspec = { root: {}, changes: [change('add-x', 3, 3)] };
  assert.equal(nx({ openspec, unclosed: inWt() }).use, '/kit:close add-x');
  assert.match(nx({ openspec, unclosed: inWt({ declined: true }) }).reason, /M14 T1/);
  assert.equal(nx({ openspec, change: 'add-x', unclosed: inWt({ declined: true }) }).use, '/kit:close add-x', 'named by the user');
  // a new change that reuses the archived one's name is work under way (group 2 review)
  const again = nx({ openspec: { root: {}, changes: [change('add-x', 1, 3)] }, unclosed: U() });
  assert.equal(again.use, '/openspec-apply-change');
  assert.match(again.unclosed, /^add-x is archived but not closed yet/);
});

test('skill-routing: Another track\'s change - closing it isn\'t offered; this track\'s own or an unlinked one is', () => {
  const track = { kind: 'milestone', id: 'M14', title: 'Outside test', source: 'remembered', changes: [], prd: [] };
  const s = nx({ track, unclosed: U({ milestones: ['M21'] }) });
  assert.match(s.reason, /For M14/);
  assert.equal(s.unclosed, undefined);
  for (const milestones of [[], ['M14'], ['M21', 'M14']]) assert.equal(nx({ track, unclosed: U({ milestones }) }).use, '/kit:close add-x');
});

test('skill-routing: Already closed - the suggestion is the same as before', () => {
  assert.deepEqual(nx({ unclosed: null }), nx({}));
});

test('skill-routing: No after the archive - the next real step with one line; Never answered - close stays first', () => {
  const s = nx({ unclosed: U({ declined: true }) });
  assert.match(s.reason, /M14 T1/);
  assert.match(s.unclosed, /^add-x is archived but not closed yet/);
  assert.equal(nx({ unclosed: U() }).use, '/kit:close add-x', 'no answer yet');
});

test('close step: a merge conflict, a missing OpenSpec, a track question and a named explore come first', () => {
  assert.equal(nx({ conflicts: [{ file: 'a.html', command: 'x', skill: '/kit:docs' }], unclosed: U() }).phase, 'rebuild');
  assert.equal(nx({ openspec: { root: null, changes: [] }, unclosed: U() }).phase, 'setup');
  assert.equal(nx({ activeMilestones: [{ id: 'M1', title: 'a' }, { id: 'M2', title: 'b' }], unclosed: U() }).use, 'pick a track');
  const explores = [{ slug: 'x', title: 'X', state: 'exploring', questions: [{ id: 'Q1', text: 'q' }], file: 'f' }];
  assert.equal(nx({ explores, explore: 'x', unclosed: U() }).use, '/openspec-explore');
  assert.equal(nx({ explores, unclosed: U() }).use, '/kit:close add-x');
});

test('skill-routing: Archived by hand, Covered by the close step - the script on a real repo', () => {
  const d = tmpDir('kit-next-close-');
  const git = (...a) => { const r = spawnGit('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: d, encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); };
  const put = (rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
  const script = f => fup(new URL(`../../plugins/kit/scripts/${f}`, import.meta.url));
  const run = (f, ...a) => spawnGit(process.execPath, [script(f), ...a], { cwd: d, encoding: 'utf8' }).stdout;
  git('init', '-q', '-b', 'main');
  put('openspec/config.yaml', 'schema: spec-driven\n'); put('.gitignore', '.claude/worktrees/\n');
  put('openspec/changes/archive/2026-12-27-add-x/proposal.md', '# P\n');
  git('add', '-A'); git('commit', '-q', '-m', 'a');
  git('worktree', 'add', '-q', '.claude/worktrees/add-x', '-b', 'wt/add-x');
  const out = run('next.mjs', '--dir', d);
  assert.match(out, /^Next: \/kit:close add-x\r?\n  why:   add-x was archived but isn't closed yet\. Left: remove its worktree\./);
  assert.doesNotMatch(out, /\n  worktree:/);
  run('close.mjs', 'not-now', '--dir', d, '--change', 'add-x');
  const after = run('next.mjs', '--dir', d);
  assert.doesNotMatch(after, /^Next: \/kit:close/);
  assert.match(after, /\n  close: add-x is archived but not closed yet/);
  assert.doesNotMatch(after, /\n  worktree:/);
});

// ---------- offer-close-after-archive verify findings (tests written before the fixes) ----------
test('verify C6: next gives the dated name when the plain one is not clear', () => {
  const u = U({ ref: '2026-12-27-add-x' });
  assert.equal(nx({ unclosed: u }).use, '/kit:close 2026-12-27-add-x');
  assert.match(nx({ unclosed: { ...u, declined: true } }).unclosed, /\/kit:close 2026-12-27-add-x$/);
  assert.equal(nx({ change: '2026-12-27-add-x', unclosed: { ...u, declined: true } }).use, '/kit:close 2026-12-27-add-x', 'named with its date');
});

test('verify X3: a second change archived in its own worktree is not work under way', () => {
  const openspec = { root: {}, changes: [change('add-w', 3, 3), change('add-x', 3, 3)] };
  assert.equal(nx({ openspec, unclosed: [inWt(), inWt({ change: 'add-w', folder: '2026-12-20-add-w' })] }).use, '/kit:close add-x');
});

test('verify X4: a PRD edited after planning does not bring back a change archived in its worktree', () => {
  const knowledge = K({ prds: [P('add-x', 'Building', { change: 'add-x' })], changes: [{ name: 'add-x', archived: false, link: { path: 'knowledge/prds/add-x.md', commit: '1a2b3c4', status: null } }] });
  const s = nx({ knowledge, changedSince: () => true, openspec: { root: {}, changes: [change('add-x', 3, 3)] }, unclosed: inWt({ declined: true }) });
  assert.doesNotMatch(s.reason, /changed after|review the plan/i);
  assert.match(s.reason, /M14 T1/, 'the PRD question waits until it is closed');
});

test('verify C5: after a no, the next skill runs next again for the full step', () => {
  const skill = fs.readFileSync(new URL('../../plugins/kit/skills/next/SKILL.md', import.meta.url), 'utf8');
  assert.match(skill, /Phase `finish`[^\n]*not-now[^\n]*run next again/);
});

// ---------- offer-close-after-archive verify round 2 (tests written before the fixes) ----------
const older = extra => inWt({ change: 'add-a', folder: '2026-12-20-add-a', ...extra });

test('skill-routing: Older change archived in its worktree - next says close it, never archive it again (verify C11)', () => {
  const openspec = { root: {}, changes: [change('add-a', 3, 3)] };
  const s = nx({ openspec, unclosed: [older()] });
  assert.equal(s.use, '/kit:close add-a');
  const declined = nx({ openspec, unclosed: [older({ declined: true })] });
  assert.match(declined.reason, /M14 T1/);
  assert.match(declined.unclosed, /^add-a is archived but not closed yet/);
  const both = nx({ openspec, unclosed: [U({ declined: true }), older()] });
  assert.equal(both.use, '/kit:close add-a', 'a no to the newest says nothing about the older one');
  const lines = nx({ openspec, unclosed: [U({ declined: true }), older({ declined: true })] });
  assert.match(format(lines), /\n  close: add-x is archived[^\n]*\n  close: add-a is archived/);
});

test('verify C12: next about the older of two archived changes answers with that one', () => {
  const openspec = { root: {}, changes: [change('add-a', 3, 3), change('add-x', 3, 3)] };
  assert.equal(nx({ openspec, change: 'add-a', unclosed: [inWt(), older()] }).use, '/kit:close add-a');
  assert.equal(nx({ openspec, change: 'add-x', unclosed: [inWt(), older()] }).use, '/kit:close add-x');
});

test('verify C13: on a track, its own change archived in a worktree is closed, not archived again', () => {
  const track = { kind: 'milestone', id: 'M14', title: 'Outside test', source: 'remembered', changes: ['add-a'], prd: [] };
  const openspec = { root: {}, changes: [change('add-a', 3, 3), change('add-x', 3, 3)] };
  const s = nx({ track, openspec, unclosed: [inWt({ milestones: ['M21'] }), older({ milestones: ['M14'] })] });
  assert.equal(s.use, '/kit:close add-a');
  const no = nx({ track, openspec, unclosed: [inWt({ milestones: ['M21'] }), older({ milestones: ['M14'], declined: true })] });
  assert.match(no.unclosed, /^add-a/);
  assert.doesNotMatch(no.unclosed, /add-x/);
  assert.notEqual(no.change, 'add-a');
});

test('verify C21: a change waiting in its worktree never takes over with its PRD question while another is under way', () => {
  const knowledge = K({ prds: [P('add-a', 'Building', { change: 'add-a' })], changes: [{ name: 'add-a', archived: false, link: null }] });
  const s = nx({ knowledge, openspec: { root: {}, changes: [change('add-a', 3, 3), change('add-y', 1, 3)] }, unclosed: [older()] });
  assert.equal(s.use, '/openspec-apply-change');
  assert.equal(s.change, 'add-y');
  assert.match(s.unclosed, /^add-a is archived but not closed yet/);
});
