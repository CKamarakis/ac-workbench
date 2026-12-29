import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { runVerify, defaultRun, TEST_TIMEOUT_MINUTES, homeRelative, addFinding, addOverride, verifyStatus, installPrepush, untestedFiles, changedFiles, readState } from '../../plugins/kit/scripts/verify.mjs';

const registry = {
  project_types: {
    'web-ui': { tests: [{ script: 'test', required: true }, { script: 'test:integration', required: false }], missing_required: 'hard', advisory: ['browser check'] },
    none: { tests: [{ script: 'test', required: false }], missing_required: 'advisory', advisory: [] },
  },
};
const g = (d, ...a) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: d, encoding: 'utf8' });
const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
function project({ type = 'web-ui', scripts = { test: 'x' } } = {}) {
  const d = tmpDir('kit-verify-');
  w(d, '.claude/kit.json', JSON.stringify({ project_type: type }));
  w(d, 'package.json', JSON.stringify({ scripts }));
  w(d, 'openspec/changes/add-x/proposal.md', '# P\n');
  g(d, 'init', '-q', '-b', 'main'); g(d, 'add', '.'); g(d, 'commit', '-qm', 'base');
  return d;
}
const runner = results => cmd => ({ status: results[cmd.replace('npm run ', '')] ?? 0, out: `ran ${cmd}\nlast line` });

// 2.1
test('all green -> pass; report has header, tests and the data comment', () => {
  const d = project({ scripts: { test: 'x', 'test:integration': 'y' } });
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const md = fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');
  assert.match(md, /^# Verify: add-x\n\nresult: pass\ndate: \d{4}-\d\d-\d\d\ncommit: \w+\ntype: web-ui/);
  assert.match(md, /\| test \| yes \| pass \|/);
  assert.match(md, /## ADVISORY[\s\S]*policy check: browser check/);
  assert.deepEqual(readState(path.join(d, 'openspec/changes/add-x/verify.md')).tests.map(t => t.result), ['pass', 'pass']);
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  assert.equal(s.type, 'web-ui');
});

test('failing required test -> fail with command and output tail', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({ test: 1 }) });
  const st = verifyStatus({ dir: d, change: 'add-x' });
  assert.equal(st.status, 'fail');
  assert.match(st.hard[0], /npm run test failed \(exit 1\)/);
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /\| T:test \| npm run test failed \(exit 1\) \| ran npm run test \/ last line \|/);
});

test('missing required script: HARD for web-ui, advisory for none; failing optional is advisory', () => {
  const a = project({ scripts: {} });
  runVerify({ dir: a, change: 'add-x', registry, run: runner({}) });
  assert.equal(verifyStatus({ dir: a, change: 'add-x' }).status, 'fail');
  const b = project({ type: 'none', scripts: {} });
  runVerify({ dir: b, change: 'add-x', registry, run: runner({}) });
  assert.equal(verifyStatus({ dir: b, change: 'add-x' }).status, 'pass');
  const c = project({ scripts: { test: 'x', 'test:integration': 'y' } });
  runVerify({ dir: c, change: 'add-x', registry, run: runner({ 'test:integration': 3 }) });
  assert.equal(verifyStatus({ dir: c, change: 'add-x' }).status, 'pass');
});

// verify-test-timeout (spec: quality-gates "Test command time limit")
test('defaultRun: limit is 15 min; a command stopped by the limit is timedOut, a non-zero exit is not', () => {
  assert.equal(TEST_TIMEOUT_MINUTES, 15);
  const slow = defaultRun(`"${process.execPath}" -e "setTimeout(()=>{},1500)"`, process.cwd(), 300);
  assert.equal(slow.timedOut, true);
  const bad = defaultRun(`"${process.execPath}" -e "process.exit(3)"`, process.cwd(), 30000);
  assert.deepEqual([bad.timedOut, bad.status], [false, 3]);
});

const outOfTime = names => cmd => names.includes(cmd.replace('npm run ', '')) ? { status: 1, timedOut: true, out: 'still running' } : { status: 0, out: '' };

test('optional suite runs out of time -> advisory "ran out", names the verify.mjs to edit, result pass', () => {
  const d = project({ scripts: { test: 'x', 'test:integration': 'y' } });
  runVerify({ dir: d, change: 'add-x', registry, run: outOfTime(['test:integration']) });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  const md = fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');
  assert.match(md, /\| test:integration \| no \| ran out after 15 min \|/);
  assert.match(md, /npm run test:integration ran out after 15 min \(not a test failure\)/);
  assert.match(md, /edit TEST_TIMEOUT_MINUTES in .*verify\.mjs \(a kit update resets it\)/);
  assert.doesNotMatch(md, /test:integration failed/);
  assert.ok(!md.includes(os.homedir()), 'the report must not carry the home folder (username)');
});

test('homeRelative: home folder shown as ~ with forward slashes; other paths unchanged', () => {
  assert.equal(homeRelative('C:\\Users\\Ann\\.claude\\plugins\\kit\\scripts\\verify.mjs', 'C:\\Users\\Ann'), '~/.claude/plugins/kit/scripts/verify.mjs');
  assert.equal(homeRelative('c:\\users\\ann\\x.mjs', 'C:\\Users\\Ann'), '~/x.mjs');
  assert.equal(homeRelative('/home/ann/.claude/v.mjs', '/home/ann'), '~/.claude/v.mjs');
  assert.equal(homeRelative('D:\\kit\\verify.mjs', 'C:\\Users\\Ann'), 'D:/kit/verify.mjs');
  assert.equal(homeRelative('C:\\Users\\Anna\\v.mjs', 'C:\\Users\\Ann'), 'C:/Users/Anna/v.mjs');
});

test('required suite runs out of time -> HARD with the same message, result fail', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: outOfTime(['test']) });
  const st = verifyStatus({ dir: d, change: 'add-x' });
  assert.equal(st.status, 'fail');
  assert.match(st.hard[0], /npm run test ran out after 15 min \(not a test failure\)/);
});

test('unknown change and missing report are reported, not guessed', () => {
  const d = project();
  assert.throws(() => runVerify({ dir: d, change: 'nope', registry, run: runner({}) }), /change not found/);
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'missing');
});

// 2.2
test('changed source file without a test is advisory; a matching or changed test clears it; config and d.ts ignored', () => {
  const d = project();
  g(d, 'checkout', '-qb', 'feature');
  w(d, 'src/lib/price.ts', 'export const p = 1;\n');
  w(d, 'src/types.d.ts', 'declare const x: 1;\n');
  w(d, 'next.config.ts', 'export default {};\n');
  w(d, 'src/app.config.ts', 'export default {};\n');
  const changed = changedFiles(d, 'add-x');
  assert.ok(changed.includes('src/lib/price.ts'));
  assert.deepEqual(untestedFiles(d, changed), ['src/lib/price.ts']);
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /U:src\/lib\/price\.ts \| changed source file without a matching test/);
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  g(d, 'add', '.'); g(d, 'commit', '-qm', 'feature');
  w(d, 'tests/unit/price.test.ts', 'test');
  g(d, 'add', '.'); g(d, 'commit', '-qm', 'test');
  assert.deepEqual(untestedFiles(d, changedFiles(d, 'add-x')), []);
  // A changed test file covers only the source files it names (health review): one edited test no longer hides the rest.
  assert.deepEqual(untestedFiles(d, ['src/lib/other.ts', 'src/x.test.ts']), ['src/lib/other.ts']);
  w(d, 'src/x.test.ts', "import { o } from './lib/other';\n");
  assert.deepEqual(untestedFiles(d, ['src/lib/other.ts', 'src/lib/third.ts', 'src/x.test.ts']), ['src/lib/third.ts']);
});

// 2.3
test('findings: high security is HARD, medium is advisory; re-run keeps findings', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'medium', text: 'missing rate limit' });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'high', text: 'SQL injection in /api/x' });
  addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'high', text: 'off-by-one' });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'fail');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const st = verifyStatus({ dir: d, change: 'add-x' });
  assert.equal(st.status, 'fail');
  assert.deepEqual(st.hard, ['security review (high)']);
  assert.throws(() => addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'critical', text: 'x' }), /severity/);
});

test('override needs a reason, only for HARD items, and turns fail into overridden', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'high', text: 'false positive' });
  addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'naming' });
  assert.throws(() => addOverride({ dir: d, change: 'add-x', item: 'S1', reason: ' ' }), /--reason is required/);
  assert.throws(() => addOverride({ dir: d, change: 'add-x', item: 'C1', reason: 'x' }), /advisory/);
  addOverride({ dir: d, change: 'add-x', item: 'S1', reason: 'known false positive: input is a constant' });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'overridden');
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /\| S1 \| known false positive: input is a constant \| \d{4}-\d\d-\d\d \|/);
});

// 2.4
test('prepush: installs once, never overwrites', () => {
  const d = project();
  const r = installPrepush({ dir: d, registry });
  assert.equal(r.installed, true);
  assert.match(fs.readFileSync(path.join(d, '.git/hooks/pre-push'), 'utf8'), /npm run test \|\|/);
  fs.writeFileSync(path.join(d, '.git/hooks/pre-push'), 'mine');
  const again = installPrepush({ dir: d, registry });
  assert.equal(again.installed, false);
  assert.match(again.reason, /already exists; left untouched/);
  assert.equal(fs.readFileSync(path.join(d, '.git/hooks/pre-push'), 'utf8'), 'mine');
});

// trial follow-up: review status + readable failure detail
import { setReview, failureDetail } from '../../plugins/kit/scripts/verify.mjs';

test('a missing security review is visible (advisory); substitute needs a note; status lists reviews', () => {
  const d = project();
  w(d, 'app/api/x/route.ts', 'export const GET = 1;\n'); // an API route: the security review is needed (faster-verify D4)
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const md = () => fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');
  assert.match(md(), /\| R:security \| security review not recorded \(did it run\?\) \|/);
  assert.match(md(), /## Reviews[\s\S]*\| security \| not recorded \|/);
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  assert.throws(() => setReview({ dir: d, change: 'add-x', source: 'security', how: 'substitute' }), /--note is required/);
  setReview({ dir: d, change: 'add-x', source: 'security', how: 'substitute', note: '/security-review could not run locally; agent reviewed the diff' });
  setReview({ dir: d, change: 'add-x', source: 'code', how: 'ran' });
  assert.doesNotMatch(md(), /R:security/);
  assert.match(md(), /\| security \| substitute \| \/security-review could not run locally; agent reviewed the diff \|/);
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).reviews.security.how, 'substitute');
  setReview({ dir: d, change: 'add-x', source: 'code', how: 'skipped', note: 'no diff' });
  assert.match(md(), /\| R:code \| code review skipped \| no diff \|/);
});

test('failure detail keeps readable error lines only, capped', () => {
  const out = "\x1b[31m FAIL \x1b[39m tests/a.test.ts\n  7| // comment\n  8| if (x) {\n     |  ^\n ⎯⎯⎯⎯⎯⎯⎯⎯[1/9]⎯\nError: Integration tests only run against the dev project (APP_ENV=development)\n> build\n";
  const d = failureDetail(out);
  assert.match(d, /Error: Integration tests only run against the dev project/);
  assert.doesNotMatch(d, /⎯|7\||\x1b/);
  assert.ok(failureDetail('x'.repeat(500)).length <= 200);
});

// design-trial 1.1-1.2: no browser reminder by default; on-request browser check
import { setBrowser } from '../../plugins/kit/scripts/verify.mjs';

test('default web-ui verify lists no browser item (registry policy)', async () => {
  const { loadRegistry } = await import('../../plugins/kit/scripts/setup.mjs');
  const d = project();
  const s = runVerify({ dir: d, change: 'add-x', registry: loadRegistry(), run: runner({}) });
  assert.ok(!s.items.some(i => /browser/i.test(`${i.what} ${i.detail ?? ''}`)));
  assert.doesNotMatch(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /Browser check/);
});

test('browser check: pass, issues (advisory, ordered), shots, replaced on re-run, kept across run', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  setBrowser({ dir: d, change: 'add-x', result: 'pass', shots: 'browser/a.png,browser/b.png' });
  let md = fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');
  assert.match(md, /## Browser check \(on request\)\n\nresult: pass  \(date: \d{4}-\d\d-\d\d\)\n\nScreenshots:\n- browser\/a\.png\n- browser\/b\.png/);
  setBrowser({ dir: d, change: 'add-x', result: 'issues', issues: ['close button overlaps image', 'no focus trap'] });
  md = fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');
  assert.match(md, /\| B1 \| browser check \| close button overlaps image \|[\s\S]*\| B2 \| browser check \| no focus trap \|/);
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  setBrowser({ dir: d, change: 'add-x', result: 'pass' });
  assert.doesNotMatch(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /\| B1 \|/);
  setBrowser({ dir: d, change: 'add-x', result: 'issues', issues: ['x'] });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /\| B1 \| browser check \| x \|/);
  assert.throws(() => setBrowser({ dir: d, change: 'add-x', result: 'issues' }), /needs at least one --issue/);
  assert.throws(() => setBrowser({ dir: d, change: 'add-x', result: 'meh' }), /pass or issues/);
});

// build-readiness 4.1: docs-scan
import { docsScan, receiptItems, setDocsSync, namedIn } from '../../plugins/kit/scripts/verify.mjs';
import { addDecision, later } from '../../plugins/kit/scripts/decisions.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

function docsProject() {
  const d = project();
  w(d, 'package.json', JSON.stringify({ scripts: { test: 'x' }, devDependencies: { vitest: '^3' } }));
  g(d, 'add', '.'); g(d, 'commit', '-qm', 'pkg');
  g(d, 'switch', '-qc', 'feat');
  w(d, 'openspec/changes/add-x/design.md', '# Design\n\nUse Playwright for the speed test.\n');
  w(d, 'openspec/changes/add-x/specs/a/spec.md', '## ADDED Requirements\n');
  g(d, 'add', '.'); g(d, 'commit', '-qm', 'docs');
  return d;
}
const commit = (d, rel, text, msg) => { w(d, rel, text); g(d, 'add', '.'); g(d, 'commit', '-qm', msg); };

test('docs-scan: artifacts committed, then 3 code commits -> codeCommitsSince 3', () => {
  const d = docsProject();
  for (const n of [1, 2, 3]) commit(d, `src/f${n}.ts`, 'x', `code ${n}`);
  commit(d, 'README.md', 'docs only', 'readme');
  const s = docsScan({ dir: d, change: 'add-x' });
  assert.match(s.docsUpdated.date, /^\d{4}-\d\d-\d\d$/);
  assert.equal(s.codeCommitsSince, 3);
});

test('docs-scan: verify.md, decisions.md and ticked tasks are not doc updates', () => {
  const d = docsProject();
  const before = docsScan({ dir: d, change: 'add-x' }).docsUpdated.commit;
  commit(d, 'src/a.ts', 'x', 'code');
  commit(d, 'openspec/changes/add-x/verify.md', 'v', 'verify');
  commit(d, 'openspec/changes/add-x/decisions.md', 'd', 'decisions');
  commit(d, 'openspec/changes/add-x/tasks.md', '- [x] 1.1\n', 'tick');
  const s = docsScan({ dir: d, change: 'add-x' });
  assert.equal(s.docsUpdated.commit, before);
  assert.equal(s.codeCommitsSince, 1);
});

test('docs-scan: an apply.md with rulings returns its items; none -> null', () => {
  const d = docsProject();
  assert.equal(docsScan({ dir: d, change: 'add-x' }).receipt, null);
  w(d, 'openspec/changes/add-x/apply.md', '# Apply\n\n## Rulings made during apply\n\n1. Corrupt body loads empty.\n2. **Port** 3101 for the speed test.\n   - nested detail\n\n## Evidence\n\n- 514 tests\n\n## Visible changes worth knowing\n\n- Shadows only at 50% zoom.\n');
  assert.deepEqual(docsScan({ dir: d, change: 'add-x' }).receipt, ['Corrupt body loads empty.', 'Port 3101 for the speed test.', 'Shadows only at 50% zoom.']);
  assert.deepEqual(receiptItems('## Notes\n- x\n'), []);
});

test('docs-scan: an added devDependency appears, planned when an artifact names it (any case)', () => {
  const d = docsProject();
  commit(d, 'package.json', JSON.stringify({ scripts: { test: 'x' }, devDependencies: { 'fake-indexeddb': '^6', playwright: '^1' } }), 'deps');
  const s = docsScan({ dir: d, change: 'add-x' });
  assert.deepEqual(s.deps.added, [{ name: 'fake-indexeddb', planned: false }, { name: 'playwright', planned: true }]);
  assert.deepEqual(s.deps.removed, ['vitest']);
});

// build-readiness 4.2: docs-sync summary and open decisions in the report
test('docs-sync section appears with its counts; open decisions are advisory and the result stays pass', () => {
  const d = docsProject();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const md0 = fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');
  assert.match(md0, /## Docs sync\n\nNot run yet\./);
  setDocsSync({ dir: d, change: 'add-x', proposed: 6, written: 5, declined: 1, leftOut: 10, unplanned: 'fake-indexeddb' });
  addDecision({ dir: d, change: 'add-x', kind: 'confirm', text: 'Corrupt board loads empty?', from: 'apply.md' });
  later({ dir: d, change: 'add-x', id: 'D1' });
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const md = fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');
  assert.match(md, /## Docs sync\n\ndocs last updated: \d{4}-\d\d-\d\d \(\w+\); code commits since: 0/);
  assert.match(md, /\| 6 \| 5 \| 1 \| 10 \|/);
  assert.match(md, /unplanned dependencies: fake-indexeddb/);
  assert.match(md, /\| O:decisions \| 1 decision still open since \d{4}-\d\d-\d\d \|/);
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  assert.equal(s.items.find(i => i.id === 'O:decisions').level, 'ADVISORY');
  assert.throws(() => setDocsSync({ dir: d, change: 'add-x', proposed: -1 }), /whole numbers/);
});

test('docs-scan: no base commit to compare with -> deps unknown (null), not "everything added"', () => {
  const d = tmpDir('kit-verify-nobase-');
  w(d, 'package.json', JSON.stringify({ dependencies: { react: '^19' } }));
  g(d, 'init', '-q', '-b', 'dev'); g(d, 'add', '.'); g(d, 'commit', '-qm', 'base');
  w(d, 'openspec/changes/add-x/proposal.md', '# P\n');
  assert.equal(docsScan({ dir: d, change: 'add-x' }).deps, null);
});

// verify C4, C5
test('namedIn: whole package names only', () => {
  assert.equal(namedIn('use playwright for the speed test', 'Playwright'), true);
  assert.equal(namedIn('render the items', 'ms'), false);
  assert.equal(namedIn('a quick reaction', 'react'), false);
  assert.equal(namedIn('add `@dnd-kit/core` for drag', '@dnd-kit/core'), true);
  assert.equal(namedIn('uses @dnd-kit/core-utils', '@dnd-kit/core'), false);
});

test('a kit report with broken data stops run instead of being renamed; "-->" in a finding round-trips', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'parser stops at } --> in text' });
  assert.equal(readState(path.join(d, 'openspec/changes/add-x/verify.md')).items.at(-1).detail, 'parser stops at } --> in text');
  const f = path.join(d, 'openspec/changes/add-x/verify.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('"change":', '<<<<<<< HEAD'));
  assert.throws(() => runVerify({ dir: d, change: 'add-x', registry, run: runner({}) }), /kit report but its data can't be read/);
  assert.equal(fs.existsSync(path.join(d, 'openspec/changes/add-x/verify-earlier.md')), false);
});

// 7.1 trial follow-ups
test('docs-sync: proposed + left out must cover every receipt item', () => {
  const d = docsProject();
  w(d, 'openspec/changes/add-x/apply.md', '# Apply\n\n## Rulings made during apply\n\n1. Port 3101.\n2. Deletes first.\n\n## Visible changes worth knowing\n\n- Fit zooms to 350%.\n');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.throws(() => setDocsSync({ dir: d, change: 'add-x', proposed: 1, written: 1, leftOut: 1 }), /receipt has 3 items but proposed \+ left out = 2/);
  assert.equal(setDocsSync({ dir: d, change: 'add-x', proposed: 2, written: 2, leftOut: 1 }).docsSync.proposed, 2);
});

test('a verify.md the kit did not write is kept as verify-earlier.md and listed (advisory), never overwritten', () => {
  const d = project();
  const dir = path.join(d, 'openspec/changes/add-x');
  w(d, 'openspec/changes/add-x/verify.md', '# Verification Report\n\nTask 10.4 open.\n');
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(fs.readFileSync(path.join(dir, 'verify-earlier.md'), 'utf8'), '# Verification Report\n\nTask 10.4 open.\n');
  const e = s.items.find(i => i.id === 'E:report');
  assert.equal(e.level, 'ADVISORY');
  assert.equal(e.detail, 'openspec/changes/add-x/verify-earlier.md');
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  // a re-run keeps the pointer and renames nothing else
  const again = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(again.items.find(i => i.id === 'E:report').detail, 'openspec/changes/add-x/verify-earlier.md');
  assert.equal(fs.existsSync(path.join(dir, 'verify-earlier-2.md')), false);
});

// kit-followups 3.1: fixed advisory findings are resolved with a note
import { resolveFinding } from '../../plugins/kit/scripts/verify.mjs';
test('resolve: an advisory finding moves to Resolved with its note and date, and stays resolved after run', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'off-by-one in paging' });
  const s = resolveFinding({ dir: d, change: 'add-x', item: 'C1', note: 'fixed in 76fbaaa' });
  assert.ok(!s.items.some(i => i.id === 'C1'));
  assert.equal(s.resolved[0].item, 'C1');
  const md = fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');
  assert.match(md, /## Resolved[\s\S]*\| C1 \| code review \(low\) - off-by-one in paging \| fixed in 76fbaaa \| \d{4}-\d\d-\d\d \|/);
  assert.doesNotMatch(md.split('## Resolved')[0], /off-by-one/);
  const again = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.ok(!again.items.some(i => i.id === 'C1'));
  assert.equal(again.resolved.length, 1);
});

test('resolve: refuses generated HARD items (a failing test), unknown items, and a missing note', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({ test: 1 }) });
  const hard = readState(path.join(d, 'openspec/changes/add-x/verify.md')).items.find(i => i.level === 'HARD');
  assert.throws(() => resolveFinding({ dir: d, change: 'add-x', item: hard.id, note: 'x' }), /generated by every run/);
  assert.throws(() => resolveFinding({ dir: d, change: 'add-x', item: 'C9', note: 'x' }), /no item "C9"/);
  addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'y' });
  assert.throws(() => resolveFinding({ dir: d, change: 'add-x', item: 'C1' }), /--note is required/);
});

// kit-followups verify C1, C2: finding ids are never reused; only review findings can be resolved
test('C1: after a resolve, a new finding gets a fresh id', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'one' });
  addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'two' });
  resolveFinding({ dir: d, change: 'add-x', item: 'C1', note: 'fixed' });
  const s = addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'three' });
  assert.deepEqual(s.items.filter(i => i.source === 'code').map(i => i.id), ['C2', 'C3']);
});

test('C2: generated items (untested file, policy check, open decisions) cannot be resolved', () => {
  const d = project();
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const policy = s.items.find(i => i.source === 'policy');
  assert.throws(() => resolveFinding({ dir: d, change: 'add-x', item: policy.id, note: 'x' }), /only review findings/);
});

// build-safeguards 3.1 (spec: quality-gates "Scenario-to-test check", "Hard failures and overrides",
// "User's OK before merge on high-risk changes", "Review against the spec")
import { setScenario, setOk, safeguardsOf, testTitles } from '../../plugins/kit/scripts/verify.mjs';
import { writeSafeguards } from '../../plugins/kit/scripts/ready.mjs';

const TR_SPEC = '## ADDED Requirements\n\n### Requirement: Reminder\nIt SHALL remind.\n\n#### Scenario: Review due\n- **WHEN** a\n- **THEN** b\n\n#### Scenario: Not due\n- **WHEN** a\n- **THEN** b\n\n## REMOVED Requirements\n\n### Requirement: Old\n**Reason**: x\n**Migration**: y\n';
function withSpec(d) {
  w(d, 'openspec/changes/add-x/specs/tool-review/spec.md', TR_SPEC);
  w(d, 'tests/reminder.test.mjs', "test('Review due: one line', () => {});\n");
  return d;
}
const rate = (reach, undo, safety) => ({ reach: { level: reach, why: 'r' }, undo: { level: undo, why: 'u' }, safety: { level: safety, why: 's' } });
const md = d => fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');
const designed = d => { if (!fs.existsSync(path.join(d, 'openspec/changes/add-x/design.md'))) w(d, 'openspec/changes/add-x/design.md', '# Design\n'); return d; };

test('Untested scenario: listed as advisory by capability and name; a test that names it counts', () => {
  const d = withSpec(project());
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.deepEqual(s.scenarioCheck.map(x => [x.name, x.status]), [['tool-review: Review due', 'named'], ['tool-review: Not due', 'missing']]);
  const item = s.items.find(i => i.id === 'N:tool-review: Not due');
  assert.equal(item.level, 'ADVISORY');
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  assert.match(md(d), /## Scenarios\n\n2 scenario\(s\): 1 with a test, 0 checked by hand, 1 without a test/);
});

test('Checked by hand: recorded with its note, not missing, and kept on a re-run', () => {
  const d = withSpec(project());
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const s = setScenario({ dir: d, change: 'add-x', name: 'tool-review: Not due', byHand: true, note: 'read the hook output' });
  assert.equal(s.items.some(i => i.id === 'N:tool-review: Not due'), false);
  assert.match(md(d), /\| tool-review: Not due \| by hand: read the hook output \|/);
  const again = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(again.scenarioCheck.find(x => x.scenario === 'Not due').status, 'by-hand');
  assert.throws(() => setScenario({ dir: d, change: 'add-x', name: 'tool-review: Nope', byHand: true, note: 'x' }), /no scenario "tool-review: Nope"/);
  assert.throws(() => setScenario({ dir: d, change: 'add-x', name: 'tool-review: Not due', byHand: true }), /--note is required/);
  assert.throws(() => setScenario({ dir: d, change: 'add-x', name: 'tool-review: Not due', test: 'tests/none.test.mjs' }), /test file not found/);
});

test('Medium finding on a high-risk change is HARD; without Safeguards it stays advisory', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'medium', text: 'token in a log line' });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  writeSafeguards({ dir: designed(d), change: 'add-x', ratings: rate('low', 'high', 'low') });
  assert.equal(safeguardsOf(d, 'add-x').ratings.undo.level, 'high');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'fail', 'the kept medium finding is re-levelled');
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'medium', text: 'second one' });
  assert.equal(readState(path.join(d, 'openspec/changes/add-x/verify.md')).items.find(i => i.id === 'S2').level, 'HARD');
});

test('OK recorded: a high-risk change shows "your OK before merge" until given; it never blocks', () => {
  const d = project();
  writeSafeguards({ dir: designed(d), change: 'add-x', ratings: rate('high', 'low', 'low') });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).okPending, true);
  assert.match(md(d), /your OK before merge: not yet/);
  setOk({ dir: d, change: 'add-x', note: 'checked the diff' });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).okPending, false);
  assert.match(md(d), /your OK before merge: given \d{4}-\d\d-\d\d \(checked the diff\)/);
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).okPending, false, 'kept on a re-run');
});

test('Review against the spec: findings V1 and probes X1 are advisory; Not chosen is said in the report', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.match(md(d), /None chosen \(no Safeguards section in design\.md\)/);
  writeSafeguards({ dir: designed(d), change: 'add-x', ratings: rate('low', 'low', 'low') });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.match(md(d), /review against the spec: not chosen/);
  writeSafeguards({ dir: designed(d), change: 'add-x', ratings: rate('medium', 'low', 'low') });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.ok(readState(path.join(d, 'openspec/changes/add-x/verify.md')).items.length >= 0);
  assert.match(md(d), /spec review not recorded/, 'chosen but not recorded -> advisory');
  addFinding({ dir: d, change: 'add-x', source: 'spec', text: 'tool-review: Review due | hook.mjs | compares with 3 days, not 30' });
  addFinding({ dir: d, change: 'add-x', source: 'probe', text: 'empty toolkit.yaml' });
  const s = setReview({ dir: d, change: 'add-x', source: 'spec', how: 'ran' });
  assert.deepEqual(s.items.filter(i => i.source === 'spec' || i.source === 'probe').map(i => [i.id, i.level]), [['V1', 'ADVISORY'], ['X1', 'ADVISORY']]);
  assert.match(md(d), /\| spec \| ran \|/);
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
});

test('scenarios CLI lists the change scenarios; REMOVED ones are left out', () => {
  const d = withSpec(project());
  const cli = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..', '..', 'plugins', 'kit', 'scripts', 'verify.mjs');
  const r = spawnSync(process.execPath, [cli, 'scenarios', '--dir', d, '--change', 'add-x'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /named\s+tool-review: Review due/);
  assert.match(r.stdout, /missing\s+tool-review: Not due/);
  assert.doesNotMatch(r.stdout, /Old/);
});

// verify of build-safeguards: verify follows the choice, not the ratings; a fixed HARD review finding can be cleared
test('a high rating without security-weighted or user-ok chosen: medium stays advisory, no OK item', () => {
  const d = designed(project());
  writeSafeguards({ dir: d, change: 'add-x', ratings: rate('high', 'low', 'low'), chosen: ['scenario-check'] });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'medium', text: 'm' });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).okPending, false);
});

test('a fixed HARD security finding is resolved with a note, and the re-run passes (L19)', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'high', text: 'secret in a log' });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'fail');
  resolveFinding({ dir: d, change: 'add-x', item: 'S1', note: 'fixed in abc123' });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  assert.match(md(d), /## Resolved[\s\S]*S1[\s\S]*fixed in abc123/);
});

test('scenario names only count in real test files, not fixtures or data under tests/', () => {
  const d = withSpec(project());
  fs.rmSync(path.join(d, 'tests/reminder.test.mjs'));
  w(d, 'tests/fixtures/data.json', '{ "note": "review due" }');
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(s.scenarioCheck.find(x => x.scenario === 'Review due').status, 'missing');
});

// github-issue-fixes 3.1-3.2 (spec: quality-gates "Scenario-to-test check", "Scenario name outside test titles",
// "Test in a touched file preferred"; issue #2)
const ESC_SPEC = name => `## ADDED Requirements\n\n### Requirement: Menu\nIt SHALL close.\n\n#### Scenario: ${name}\n- **WHEN** a\n- **THEN** b\n`;
test('quality-gates: Name only in a comment', () => {
  const d = project();
  w(d, 'openspec/changes/add-x/specs/menu/spec.md', ESC_SPEC('Escape'));
  w(d, 'tests/theme.test.mjs', "test('theme colours have enough contrast', () => {\n  // escape hatch for old browsers\n});\n");
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.deepEqual(s.scenarioCheck.map(x => [x.status, x.test]), [['maybe', 'tests/theme.test.mjs']]);
  const item = s.items.find(i => i.id === 'N:menu: Escape');
  assert.equal(item.level, 'ADVISORY');
  assert.match(item.what, /scenario test unclear/);
  assert.match(md(d), /1 scenario\(s\): 1 with a test \(1 maybe\), 0 checked by hand, 0 without a test/);
  assert.match(md(d), /\| menu: Escape \| maybe: tests\/theme\.test\.mjs \(name not in a test title\) \|/);
  setScenario({ dir: d, change: 'add-x', name: 'menu: Escape', byHand: true, note: 'pressed Escape' });
  assert.equal(readState(path.join(d, 'openspec/changes/add-x/verify.md')).items.some(i => i.id === 'N:menu: Escape'), false, 'recording clears it');
});

test('quality-gates: Part of a longer word', () => {
  const d = project();
  w(d, 'openspec/changes/add-x/specs/menu/spec.md', ESC_SPEC('Cancel'));
  w(d, 'tests/fee.test.mjs', "test('cancellation fee is shown', () => {});\n");
  assert.equal(runVerify({ dir: d, change: 'add-x', registry, run: runner({}) }).scenarioCheck[0].status, 'missing');
  w(d, 'tests/fee.test.mjs', "it.only(\"cancel twice\", () => {});\n");
  assert.equal(runVerify({ dir: d, change: 'add-x', registry, run: runner({}) }).scenarioCheck[0].status, 'named');
});

// github-issue-fixes verify V1, X4 (spec: quality-gates "Title of a table test", "Quote in a title", "Test inside a comment")
test('quality-gates: Title of a table test', () => {
  const d = project();
  w(d, 'openspec/changes/add-x/specs/menu/spec.md', ESC_SPEC('Cancel'));
  w(d, 'tests/fee.test.mjs', "describe.each([[1, 'a'], [2, fn(3)]])('Cancel: closes the dialog', () => {});\n");
  assert.equal(runVerify({ dir: d, change: 'add-x', registry, run: runner({}) }).scenarioCheck[0].status, 'named');
});

test("quality-gates: Quote in a title", () => {
  const d = project();
  w(d, 'openspec/changes/add-x/specs/menu/spec.md', ESC_SPEC("User's cart"));
  w(d, 'tests/cart.test.mjs', "const re = /\"/;\ntest('user\\'s cart is kept', () => {});\n");
  assert.equal(runVerify({ dir: d, change: 'add-x', registry, run: runner({}) }).scenarioCheck[0].status, 'named');
});

test('quality-gates: Test inside a comment', () => {
  const d = project();
  w(d, 'openspec/changes/add-x/specs/menu/spec.md', ESC_SPEC('Escape'));
  w(d, 'tests/menu.test.mjs', "// it('escape closes the menu', () => {});\n/* test('escape again') */\ntest('opens on click: see https://x.test/a', () => {});\n");
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(s.scenarioCheck[0].status, 'maybe');
  assert.deepEqual(testTitles("test('opens on click: see https://x.test/a', () => {});"), ['opens on click: see https://x.test/a'], 'a // inside a string is not a comment');
});

test('quality-gates: Touched file preferred', () => {
  const d = withSpec(project());
  w(d, 'tests/a-old.test.mjs', "test('Review due: old', () => {});\n");
  g(d, 'add', '-A'); g(d, 'commit', '-qm', 'old tests'); g(d, 'checkout', '-qb', 'feature');
  w(d, 'tests/z-new.test.mjs', "test('Review due: new', () => {});\n");
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(s.scenarioCheck.find(x => x.scenario === 'Review due').test, 'tests/z-new.test.mjs');
});

// design-system trial on Acme (spec: quality-gates "Common name in an untouched test"): "Keyboard" named an unrelated test
test('quality-gates: Common name in an untouched test', () => {
  const d = project();
  w(d, 'openspec/changes/add-x/specs/menu/spec.md', ESC_SPEC('Keyboard'));
  w(d, 'tests/viewport.test.mjs', "test('keyboard opens on a phone', () => {});\n");
  g(d, 'add', '-A'); g(d, 'commit', '-qm', 'old tests'); g(d, 'checkout', '-qb', 'feature');
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.deepEqual(s.scenarioCheck.map(x => [x.status, x.test]), [['maybe', 'tests/viewport.test.mjs']]);
  w(d, 'tests/viewport.test.mjs', "test('keyboard opens on a phone', () => {});\ntest('menu: Keyboard - arrows move', () => {});\n");
  g(d, 'add', '-A'); g(d, 'commit', '-qm', 'full name, still in main'); g(d, 'checkout', '-q', 'main'); g(d, 'merge', '-q', 'feature'); g(d, 'checkout', '-qb', 'feature2');
  assert.equal(runVerify({ dir: d, change: 'add-x', registry, run: runner({}) }).scenarioCheck[0].status, 'named', 'the full capability: scenario form counts anywhere');
});

// ui-flow-with-impeccable 3.1 (spec: quality-gates "UI review at verify")
const webProject = () => {
  const d = designed(project());
  w(d, '.claude/kit.json', JSON.stringify({ project_type: 'web-ui' }));
  writeSafeguards({ dir: d, change: 'add-x', ratings: rate('low', 'low', 'low'), uiWhy: 'src/app/board/page.tsx' });
  return d;
};

test('Chosen and run: a UI finding is advisory (I1) with its report link; the review shows as ran', () => {
  const d = webProject();
  w(d, 'PRODUCT.md', '# P\n'); w(d, 'DESIGN.md', '# D\n');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'ui', severity: 'medium', text: 'low-contrast label on the board header | .impeccable/critique/board.md' });
  const s = setReview({ dir: d, change: 'add-x', source: 'ui', how: 'ran' });
  const f = s.items.find(i => i.id === 'I1');
  assert.equal(f.level, 'ADVISORY');
  assert.match(f.detail, /\.impeccable\/critique\/board\.md/);
  assert.match(md(d), /\| ui \| ran \|/);
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
});

test('Chosen, not recorded: "ui review not recorded" is advisory', () => {
  const d = webProject();
  w(d, 'PRODUCT.md', '# P\n'); w(d, 'DESIGN.md', '# D\n');
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.match(md(d), /ui review not recorded/);
  assert.equal(s.items.some(i => i.source === 'ui-context'), false, 'context files present: no missing item');
});

test('Design context missing: PRODUCT.md and DESIGN.md are listed with the command that writes them', () => {
  const d = webProject();
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.deepEqual(s.items.filter(i => i.source === 'ui-context').map(i => [i.id, i.level]), [['M:PRODUCT.md', 'ADVISORY'], ['M:DESIGN.md', 'ADVISORY']]);
  assert.match(md(d), /DESIGN\.md is missing for the UI review: offer \/impeccable document first/);
});

test('App can not run / Impeccable not installed: the UI review is recorded as substitute or skipped with a note', () => {
  const d = webProject();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.throws(() => setReview({ dir: d, change: 'add-x', source: 'ui', how: 'substitute' }), /--note is required/);
  setReview({ dir: d, change: 'add-x', source: 'ui', how: 'substitute', note: 'app could not start; reviewed code and goldens' });
  assert.match(md(d), /\| ui \| substitute \| app could not start/);
  setReview({ dir: d, change: 'add-x', source: 'ui', how: 'skipped', note: 'Impeccable not installed; install declined' });
  assert.match(md(d), /ui review skipped/);
});

test('UI review not chosen: the report says so in a web-ui project, and no ui row is required; other projects get no line', () => {
  const d = designed(project());
  w(d, '.claude/kit.json', JSON.stringify({ project_type: 'web-ui' }));
  writeSafeguards({ dir: d, change: 'add-x', ratings: rate('low', 'low', 'low') });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.match(md(d), /ui review: not chosen/);
  assert.doesNotMatch(md(d), /ui review not recorded/);
  const cli = designed(project({ type: 'none' }));
  runVerify({ dir: cli, change: 'add-x', registry, run: runner({}) });
  assert.doesNotMatch(md(cli), /ui review/);
});

test('quality-gates: UI review dropped - the report says the design check did not run either', () => {
  const d = designed(project());
  w(d, '.claude/kit.json', JSON.stringify({ project_type: 'web-ui' }));
  writeSafeguards({ dir: d, change: 'add-x', ratings: rate('low', 'low', 'low'), uiWhy: 'src/components/label-colour.tsx', chosen: ['scenario-check'] });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.match(md(d), /ui review: not chosen, so the design check didn't run either/);
});

test('a field verify does not know about survives a re-run (health check 2026-12-18)', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const f = path.join(d, 'openspec/changes/add-x/verify.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('"change":"add-x"', '"change":"add-x","future":{"kept":true}'));
  assert.deepEqual(readState(f).future, { kept: true }, 'set up');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.deepEqual(readState(f).future, { kept: true });
});

test('safeguards removed from the design leave the report on a re-run (verify 2.2.1 review)', () => {
  const d = project();
  w(d, 'openspec/changes/add-x/design.md', '# D\n');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const f = path.join(d, 'openspec/changes/add-x/verify.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('"change":"add-x"', '"change":"add-x","safeguards":{"chosen":["spec-review"]}'));
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(readState(f).safeguards, undefined);
});

test('changes committed straight to main still count as changed (base on main is the change\'s first commit)', () => {
  const d = project();
  w(d, 'src/lib/price.ts', 'export const p = 1;\n'); g(d, 'add', '.'); g(d, 'commit', '-qm', 'build on main');
  assert.ok(changedFiles(d, 'add-x').includes('src/lib/price.ts'));
  assert.deepEqual(untestedFiles(d, changedFiles(d, 'add-x')), ['src/lib/price.ts']);
});

test('docs-scan: on a branch already merged into main, an added dependency still appears (base falls back on any branch)', () => {
  const d = docsProject();
  g(d, 'checkout', '-qb', 'feature');
  commit(d, 'package.json', JSON.stringify({ scripts: { test: 'x' }, devDependencies: { 'fake-indexeddb': '^6' } }), 'deps');
  g(d, 'checkout', '-q', 'main'); g(d, 'merge', '-q', '--ff-only', 'feature'); g(d, 'checkout', '-q', 'feature');
  assert.deepEqual(docsScan({ dir: d, change: 'add-x' }).deps.added.map(x => x.name), ['fake-indexeddb']);
});

test('on main, files committed together with the change folder count as changed', () => {
  const d = tmpDir('kit-verify-');
  w(d, 'README.md', 'x\n'); g(d, 'init', '-q', '-b', 'main'); g(d, 'add', '.'); g(d, 'commit', '-qm', 'base');
  w(d, 'openspec/changes/add-y/proposal.md', '# P\n'); w(d, 'src/y.ts', 'export const y = 1;\n');
  g(d, 'add', '.'); g(d, 'commit', '-qm', 'plan and build together');
  assert.ok(changedFiles(d, 'add-y').includes('src/y.ts'));
});

// ---------- faster-verify group 1: recording while the tests run, reuse on the same code ----------
import { result as verifyResult } from '../../plugins/kit/scripts/verify.mjs';

test('faster-verify 1.1: a finding recorded while the tests run is recorded, and the report reads running meanwhile', () => {
  const d = project();
  let during = null;
  const run = () => {
    during = verifyStatus({ dir: d, change: 'add-x' });
    addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'recorded during the run' });
    return { status: 0, out: '' };
  };
  const s = runVerify({ dir: d, change: 'add-x', registry, run });
  assert.equal(during.status, 'running');
  assert.match(during.hard.join(' '), /haven't finished/);
  assert.ok(s.items.some(i => i.detail === 'recorded during the run'));
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  assert.equal(readState(path.join(d, 'openspec/changes/add-x/verify.md')).running, undefined);
});

test('faster-verify 1.1: a run stopped half way leaves running, which never passes; no report means no finding', () => {
  const d = project();
  assert.throws(() => addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'x' }), /no report yet/);
  assert.throws(() => runVerify({ dir: d, change: 'add-x', registry, run: () => { throw new Error('killed'); } }), /killed/);
  const st = verifyStatus({ dir: d, change: 'add-x' });
  assert.equal(st.status, 'running');
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /result: running[\s\S]*running since/);
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
});

test('faster-verify 1.2: review, scenario link, resolve and browser check recorded during a run all survive it', () => {
  const d = project();
  w(d, 'openspec/changes/add-x/specs/cap/spec.md', '## ADDED Requirements\n\n### Requirement: R\nText.\n\n#### Scenario: Saves\n- **WHEN** x\n- **THEN** y\n');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'to resolve' });
  const run = () => {
    setReview({ dir: d, change: 'add-x', source: 'code', how: 'ran' });
    setScenario({ dir: d, change: 'add-x', name: 'cap: Saves', byHand: true, note: 'clicked it' });
    resolveFinding({ dir: d, change: 'add-x', item: 'C1', note: 'fixed in abc' });
    setBrowser({ dir: d, change: 'add-x', result: 'pass' });
    return { status: 0, out: '' };
  };
  const s = runVerify({ dir: d, change: 'add-x', registry, run, fresh: true });
  assert.equal(s.reviews.code.how, 'ran');
  assert.equal(s.scenarios['cap: Saves'].byHand, true);
  assert.equal(s.scenarioCheck[0].status, 'by-hand');
  assert.deepEqual(s.resolved.map(r => r.item), ['C1']);
  assert.ok(!s.items.some(i => i.id === 'C1'));
  assert.equal(s.browser.result, 'pass');
});

test('faster-verify 1.3: same code after a pass reuses the results; changed code or --fresh runs them all, an earlier failure only itself', () => {
  const d = project({ scripts: { test: 'x', 'test:integration': 'y' } });
  let calls = 0;
  const counting = results => cmd => { calls++; return runner(results)(cmd); };
  runVerify({ dir: d, change: 'add-x', registry, run: counting({}) });
  assert.equal(calls, 2);
  const again = runVerify({ dir: d, change: 'add-x', registry, run: counting({}) });
  assert.equal(calls, 2);
  assert.ok(again.tests.every(t => t.reused));
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /\| test \| yes \| pass \(reused from \d{4}-\d\d-\d\d: same code\) \|/);
  runVerify({ dir: d, change: 'add-x', registry, run: counting({}), fresh: true });
  assert.equal(calls, 4);
  w(d, 'src/a.ts', 'export const a = 1;\n');
  runVerify({ dir: d, change: 'add-x', registry, run: counting({ test: 1 }) });
  assert.equal(calls, 6);
  runVerify({ dir: d, change: 'add-x', registry, run: counting({}) });
  assert.equal(calls, 7, 'only the failed script runs again');
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
});

test('faster-verify 1.4: docs-sync refreshes open decisions without a run; a code finding defaults to medium', () => {
  const d = docsProject();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addDecision({ dir: d, change: 'add-x', kind: 'confirm', text: 'Keep it?', from: 'apply.md' });
  later({ dir: d, change: 'add-x', id: 'D1' });
  const s = setDocsSync({ dir: d, change: 'add-x', proposed: 1, written: 0, declined: 0, leftOut: 0 });
  assert.match(s.items.find(i => i.id === 'O:decisions').what, /1 decision still open/);
  const f = addFinding({ dir: d, change: 'add-x', source: 'code', text: 'no severity given' });
  assert.equal(f.items.find(i => i.detail === 'no severity given').severity, 'medium');
  assert.throws(() => addFinding({ dir: d, change: 'add-x', source: 'security', text: 'x' }), /--severity/);
});

// ---------- faster-verify group 2: commands that run when present or when offered ----------
const registry2 = {
  project_types: {
    'web-ui': {
      tests: [
        { script: 'test', required: true },
        { script: 'typecheck', also: ['type-check'], when: 'present', required: true },
        { script: 'test:browser', also: ['test:e2e'], when: 'present', required: true },
        { script: 'lint', when: 'present', required: false },
        { script: 'build', when: 'offered', required: true },
      ],
      missing_required: 'hard', advisory: [],
    },
  },
};

test('faster-verify 2.1: another name runs; a missing "present" script adds no row or item; type check failure is HARD, lint advisory', () => {
  const d = project({ scripts: { test: 'x', 'type-check': 'y', lint: 'z' } });
  const ran = [];
  const s = runVerify({ dir: d, change: 'add-x', registry: registry2, run: cmd => { ran.push(cmd); return { status: cmd.endsWith('lint') ? 1 : 0, out: '' }; } });
  assert.deepEqual(ran, ['npm run test', 'npm run type-check', 'npm run lint']);
  assert.deepEqual(s.tests.map(t => t.script), ['test', 'type-check', 'lint']);
  assert.ok(!s.items.some(i => /browser|build/.test(i.id)));
  assert.equal(s.items.find(i => i.id === 'T:lint').level, 'ADVISORY');
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  const e = project({ scripts: { test: 'x', typecheck: 'y' } });
  runVerify({ dir: e, change: 'add-x', registry: registry2, run: runner({ typecheck: 2 }) });
  assert.match(verifyStatus({ dir: e, change: 'add-x' }).hard.join(' '), /npm run typecheck failed/);
});

test('faster-verify 2.3: a new package offers the build; --with runs it and sticks; a failed build is HARD; --skip stops the offer', () => {
  const d = project({ scripts: { test: 'x', build: 'b' } });
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ scripts: { test: 'x', build: 'b' }, dependencies: { 'left-pad': '1' } }));
  const ran = [];
  const rec = res => cmd => { ran.push(cmd); return runner(res)(cmd); };
  const s = runVerify({ dir: d, change: 'add-x', registry: registry2, run: rec({}) });
  assert.deepEqual(ran, ['npm run test']);
  assert.match(s.offers[0].why, /adds left-pad/);
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /\| build \| - \| not run: worth running/);
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: rec({ build: 1 }), withScripts: ['build'] });
  assert.match(verifyStatus({ dir: d, change: 'add-x' }).hard.join(' '), /npm run build failed/);
  ran.length = 0;
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: rec({}) });
  assert.ok(ran.includes('npm run build'), 'the yes sticks, so a failed build is run again');
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  const s2 = runVerify({ dir: d, change: 'add-x', registry: registry2, run: rec({}), skipScripts: ['build'] });
  assert.equal(s2.offers, undefined);
});

test('faster-verify 2.3: a component-only change gets no build offer, and the build does not run', () => {
  const d = project({ scripts: { test: 'x', build: 'b' } });
  g(d, 'checkout', '-q', '-b', 'feature');
  w(d, 'src/components/Card.tsx', 'export const Card = () => null;\n');
  const ran = [];
  const s = runVerify({ dir: d, change: 'add-x', registry: registry2, run: cmd => { ran.push(cmd); return { status: 0, out: '' }; } });
  assert.equal(s.offers, undefined);
  assert.deepEqual(ran, ['npm run test']);
});

test('faster-verify review fix: a script that became required is run again, not reused from an advisory failure', () => {
  const d = project({ scripts: { test: 'x', 'test:integration': 'y' } });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({ 'test:integration': 2 }) });
  const strict = { project_types: { 'web-ui': { ...registry.project_types['web-ui'], tests: [{ script: 'test', required: true }, { script: 'test:integration', required: true }] } } };
  const ran = [];
  runVerify({ dir: d, change: 'add-x', registry: strict, run: cmd => { ran.push(cmd); return runner({ 'test:integration': 2 })(cmd); } });
  assert.deepEqual(ran, ['npm run test:integration']);
  assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'fail');
});

test('faster-verify review fix: T:running cannot be overridden', () => {
  const d = project();
  assert.throws(() => runVerify({ dir: d, change: 'add-x', registry, run: () => { throw new Error('killed'); } }));
  assert.throws(() => addOverride({ dir: d, change: 'add-x', item: 'T:running', reason: 'x' }), /run verify again/);
});

// ---------- faster-verify group 3: security review only when it matters ----------
import { securityNeed, reviewItems as reviewItemsOf } from '../../plugins/kit/scripts/verify.mjs';

const branchProject = () => { const d = project(); g(d, 'checkout', '-q', '-b', 'feature'); return d; };

test('faster-verify 3.1: a styles-only change records the security review as not needed, with no R:security item', () => {
  const d = branchProject();
  w(d, 'src/styles/card.css', '.card { color: red; }\n');
  w(d, 'src/components/Card.tsx', 'export const Card = () => null;\n');
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.deepEqual([s.reviews.security.how, s.reviews.security.note], ['not needed', 'no risky files, no new packages, no risky code']);
  assert.ok(!s.items.some(i => i.id === 'R:security') && !reviewItemsOf(s).some(i => i.id === 'R:security'));
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /\| security \| not needed \| no risky files, no new packages, no risky code \|/);
  assert.throws(() => setReview({ dir: d, change: 'add-x', source: 'security', how: 'not needed', note: 'x' }), /--how must be/);
});

test('faster-verify 3.1: an upload route makes it needed and clears an earlier not needed; a review that ran is kept', () => {
  const d = branchProject();
  w(d, 'src/components/Card.tsx', 'export const Card = () => null;\n');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  w(d, 'app/api/upload/route.ts', 'export const POST = 1;\n');
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(s.reviews.security, undefined);
  assert.match(s.securityNeed.why, /app\/api\/upload\/route\.ts/);
  assert.ok(reviewItemsOf(s).some(i => i.id === 'R:security'));
  setReview({ dir: d, change: 'add-x', source: 'security', how: 'ran' });
  fs.rmSync(path.join(d, 'app'), { recursive: true });
  const s2 = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(s2.reviews.security.how, 'ran', 'the user asked for it, or it ran: it stays');
});

test('faster-verify 3.1: safety rated high makes it needed; test and plan files never do', () => {
  assert.equal(securityNeed(['src/a.ts'], { ratings: { safety: { level: 'high' } } }).needed, true);
  assert.match(securityNeed(['src/a.ts'], { ratings: { safety: { level: 'high' } } }).why, /safety rated high/);
  assert.equal(securityNeed(['tests/auth.test.ts', 'openspec/changes/x/specs/auth/spec.md', 'knowledge/notes/login.md'], null).needed, false);
  assert.equal(securityNeed(['supabase/migrations/0032.sql'], null).needed, true);
  assert.equal(securityNeed(['.env.local'], null).needed, true);
});

test('faster-verify review fix: --skip build after a failed build is refused, so the HARD item stays', () => {
  const d = project({ scripts: { test: 'x', build: 'b' } });
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: runner({ build: 1 }), withScripts: ['build'] });
  assert.throws(() => runVerify({ dir: d, change: 'add-x', registry: registry2, run: runner({}), skipScripts: ['build'] }), /build failed.*can't be skipped/);
  assert.match(verifyStatus({ dir: d, change: 'add-x' }).hard.join(' '), /npm run build failed/);
});

// ---------- faster-verify group 4: fix all checked before a re-run ----------
import { openFindings, keepFinding } from '../../plugins/kit/scripts/verify.mjs';

test('faster-verify 4.1: open lists unresolved, unkept findings; keep needs a reason, refuses HARD and generated items', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  for (const n of [1, 2, 3, 4]) addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: `finding ${n}` });
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'high', text: 'secret in log' });
  for (const id of ['C1', 'C2', 'C3']) resolveFinding({ dir: d, change: 'add-x', item: id, note: 'fixed in abc' });
  assert.deepEqual(openFindings({ dir: d, change: 'add-x' }).map(x => x.id), ['C4', 'S1']);
  assert.throws(() => keepFinding({ dir: d, change: 'add-x', item: 'C4' }), /--reason is required/);
  assert.throws(() => keepFinding({ dir: d, change: 'add-x', item: 'S1', reason: 'x' }), /can't be kept, only fixed or overridden/);
  assert.throws(() => keepFinding({ dir: d, change: 'add-x', item: 'P1', reason: 'x' }), /no item|generated/);
  const s = keepFinding({ dir: d, change: 'add-x', item: 'C4', reason: 'we never show that list on phones' });
  assert.deepEqual(openFindings({ dir: d, change: 'add-x' }).map(x => x.id), ['S1']);
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8'), /## Kept \(your call\)[\s\S]*\| C4 \| code review \(low\) - finding 4 \| we never show that list on phones \|/);
  const again = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.ok(!again.items.some(i => i.id === 'C4') && again.kept.length === 1, 'a re-run keeps it kept');
  assert.equal(addFinding({ dir: d, change: 'add-x', source: 'code', text: 'new' }).items.at(-1).id, 'C5');
  assert.ok(s.kept);
});

// ---------- spec review fixes for groups 3 and 4 (tests written before the fixes) ----------
test('review fix 3: camelCase, route groups, server files, actions, API flat routes and env modules need the review', () => {
  for (const f of ['src/components/LoginForm.tsx', 'src/hooks/useAuth.ts', 'src/providers/AuthProvider.tsx', 'src/hooks/useSession.ts', 'src/lib/supabaseClient.ts', 'src/lib/fileUpload.ts', 'app/(auth)/layout.tsx', 'src/server.ts', 'src/routes/settings/+page.server.ts', 'src/hooks.server.ts', 'app/dashboard/actions.ts', 'app/routes/api.users.ts', 'src/env.ts', 'app/api/test/route.ts']) {
    assert.equal(securityNeed([f], null).needed, true, f);
  }
  for (const f of ['src/components/Card.tsx', 'src/styles/card.css', 'src/hooks/useTokens.ts', 'src/features/author/name.tsx', 'tests/auth.test.ts', 'src/auth/session.test.ts']) {
    assert.equal(securityNeed([f], null).needed, false, f);
  }
});

test('review fix 3: an empty or unreadable file list means needed, not "not needed"', () => {
  const n = securityNeed([], null);
  assert.equal(n.needed, true);
  assert.match(n.why, /couldn't tell which files/);
});

test('review fix 3: a stale "not needed" is cleared before the tests start; the report names why it is needed', () => {
  const d = branchProject();
  w(d, 'src/styles/card.css', '.c{}\n');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  w(d, 'app/api/upload/route.ts', 'export const POST = 1;\n');
  let mid = null;
  const s = runVerify({ dir: d, change: 'add-x', registry, run: () => { mid = readState(path.join(d, 'openspec/changes/add-x/verify.md')); return { status: 0, out: '' }; } });
  assert.equal(mid.reviews.security, undefined, 'no stale not needed while the tests run');
  assert.match(reviewItemsOf(s).find(i => i.id === 'R:security').detail, /app\/api\/upload\/route\.ts/);
});

test('review fix 2: an overridden failed build can be skipped', () => {
  const d = project({ scripts: { test: 'x', build: 'b' } });
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: runner({ build: 1 }), withScripts: ['build'] });
  addOverride({ dir: d, change: 'add-x', item: 'T:build', reason: 'deploys build elsewhere' });
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: runner({}), skipScripts: ['build'] });
});

test('review fix 4: an overridden HARD finding has its answer, so open leaves it out', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'high', text: 'false positive' });
  addOverride({ dir: d, change: 'add-x', item: 'S1', reason: 'test fixture, not a secret' });
  assert.deepEqual(openFindings({ dir: d, change: 'add-x' }), []);
});

test('review fix 4: a kept medium security finding comes back as HARD when the change becomes high-risk', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'medium', text: 'weak check' });
  keepFinding({ dir: d, change: 'add-x', item: 'S1', reason: 'fine for now' });
  w(d, 'openspec/changes/add-x/design.md', '# D\n\n<!-- kit-safeguards-data {"ratings":{"reach":{"level":"low"},"undo":{"level":"low"},"safety":{"level":"high"}},"chosen":["security-weighted"]} -->\n');
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(s.items.find(i => i.id === 'S1')?.level, 'HARD');
  assert.ok(!(s.kept ?? []).some(k => k.item === 'S1'));
});

// ---------- loose ends after the build (tests written before the fixes) ----------
test('loose end: finding --json says when a code finding severity was defaulted to medium', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const VERIFY = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..', '..', 'plugins', 'kit', 'scripts', 'verify.mjs');
  const r = spawnSync(process.execPath, [VERIFY, 'finding', '--dir', d, '--change', 'add-x', '--source', 'code', '--text', 'x', '--json'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).severityDefaulted, 'medium');
});

test('loose end: a git-ignored env file changed since the branch started makes the security review needed', () => {
  const d = branchProject();
  w(d, '.gitignore', '.env.local\n');
  w(d, 'src/styles/card.css', '.c{}\n');
  w(d, '.env.local', 'KEY=1\n');
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(s.securityNeed.needed, true);
  assert.match(s.securityNeed.why, /\.env\.local/);
});

// ---------- verify findings on faster-verify itself (fix all; tests written before the fixes) ----------
import { ignoredEnvFiles, openFindings as openOf, keepFinding as keepOf } from '../../plugins/kit/scripts/verify.mjs';
const counting = (results = {}) => { const calls = []; const f = cmd => { calls.push(cmd); return runner(results)(cmd); }; f.calls = calls; return f; };

test('verify S1: tests are reused only from this machine\'s own record, never from a committed report alone', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const again = counting();
  runVerify({ dir: d, change: 'add-x', registry, run: again });
  assert.equal(again.calls.length, 0, 'same code, own record: reused');
  fs.rmSync(path.join(d, '.kit-tmp'), { recursive: true, force: true }); // a fresh clone with the committed report
  const clone = counting();
  runVerify({ dir: d, change: 'add-x', registry, run: clone });
  assert.deepEqual(clone.calls, ['npm run test'], 'no own record: the tests run');
});

test('verify S2: a yes to the build in a committed report alone does not run the build', () => {
  const d = project({ scripts: { test: 'x', build: 'b' } });
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: runner({}) });
  const file = path.join(d, 'openspec/changes/add-x/verify.md');
  const s = readState(file);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(JSON.stringify(s).slice(0, 0) + '"change":', '"wanted":["build"],"change":'));
  assert.deepEqual(readState(file).wanted, ['build'], 'planted');
  const r = counting();
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: r, fresh: true });
  assert.ok(!r.calls.includes('npm run build'));
});

test('verify C1: a finding recorded between the run\'s first read and its first save is kept', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}), fresh: true, beforeStart: () => addFinding({ dir: d, change: 'add-x', source: 'code', severity: 'low', text: 'early' }) });
  assert.ok(s.items.some(i => i.what === 'code review (low)' || i.detail === 'early'), JSON.stringify(s.items.map(i => i.detail)));
});

test('verify V1: a copy-only change shows "not needed" while the tests are still running', () => {
  const d = branchProject();
  w(d, 'src/styles/card.css', '.c{}\n');
  let mid = null;
  runVerify({ dir: d, change: 'add-x', registry, run: () => { mid = readState(path.join(d, 'openspec/changes/add-x/verify.md')); return { status: 0, out: '' }; } });
  assert.equal(mid.reviews.security?.how, 'not needed');
});

test('verify X1: a second run while another one is going is refused', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const sleeper = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)']);
  try {
    const file = path.join(d, 'openspec/changes/add-x/verify.md');
    const s = readState(file);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('"change":', `"running":{"started":"${new Date().toISOString()}","pid":${sleeper.pid}},"change":`));
    assert.ok(readState(file).running, 'planted');
    assert.throws(() => runVerify({ dir: d, change: 'add-x', registry, run: runner({}) }), /another verify run is going/);
  } finally { sleeper.kill(); }
});

test('verify X2: an error after the tests leaves a HARD error item, not a run that looks stopped', () => {
  const d = project();
  assert.throws(() => runVerify({ dir: d, change: 'add-x', registry, run: runner({}), beforeFinish: () => { throw new Error('boom'); } }), /boom/);
  const s = readState(path.join(d, 'openspec/changes/add-x/verify.md'));
  assert.ok(!s.running);
  assert.ok(!s.items.some(i => i.id === 'T:running'));
  assert.match(s.items.find(i => i.id === 'T:error')?.what ?? '', /verify stopped with an error: boom/);
  assert.equal(s.items.find(i => i.id === 'T:error').level, 'HARD');
});

test('verify X4: the pre-push hook never runs an offered command such as the build', () => {
  const d = project({ scripts: { build: 'b' } });
  assert.throws(() => installPrepush({ dir: d, registry: registry2 }), /no test script/);
});

test('verify X5: a kept medium security finding that blocks again shows in open and leaves Kept', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'medium', text: 'weak check' });
  keepOf({ dir: d, change: 'add-x', item: 'S1', reason: 'fine for now' });
  w(d, 'openspec/changes/add-x/design.md', '# D\n\n<!-- kit-safeguards-data {"ratings":{"reach":{"level":"low"},"undo":{"level":"low"},"safety":{"level":"high"}},"chosen":["security-weighted"]} -->\n');
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const open = openOf({ dir: d, change: 'add-x' });
  assert.ok(open.some(o => o.id === 'S1' && o.level === 'HARD'), JSON.stringify(open));
  assert.ok(!(readState(path.join(d, 'openspec/changes/add-x/verify.md')).kept ?? []).some(k => k.item === 'S1'));
});

test('verify C5: a reused test row keeps its time for /kit:health', () => {
  const d = project();
  runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.ok(s.tests[0].reused);
  assert.equal(typeof s.tests[0].seconds, 'number');
});

test('verify S7 and C3: env files inside an ignored folder, and on a change from the first commit, are seen', () => {
  const d = project();
  g(d, 'checkout', '-q', '-b', 'feature');
  w(d, '.gitignore', 'config/\n.env.local\n');
  g(d, 'add', '.gitignore'); g(d, 'commit', '-qm', 'ignore');
  w(d, 'config/.env.local', 'K=1\n');
  w(d, '.env.local', 'K=1\n');
  assert.deepEqual(ignoredEnvFiles(d, 'add-x').sort(), ['.env.local', 'config/.env.local']);
});

test('verify C2: an env file copied unchanged from the main checkout into a worktree is not a change', () => {
  const d = project();
  w(d, '.gitignore', '.env.local\n'); g(d, 'add', '.gitignore'); g(d, 'commit', '-qm', 'ignore');
  w(d, '.env.local', 'K=1\n');
  const wt = path.join(d, '.claude/worktrees/x');
  g(d, 'worktree', 'add', '-q', wt, '-b', 'wt/x');
  w(wt, '.env.local', 'K=1\n'); // a copy, with a fresh file time
  assert.deepEqual(ignoredEnvFiles(wt, 'add-x'), []);
  w(wt, '.env.local', 'K=2\n');
  assert.deepEqual(ignoredEnvFiles(wt, 'add-x'), ['.env.local']);
});

test('verify C4: the skill quotes the offer line the way the summary prints it', () => {
  const skill = fs.readFileSync(new URL('../../plugins/kit/skills/verify/SKILL.md', import.meta.url), 'utf8');
  assert.match(skill, /`offer    build: <why>/);
});

test('verify S3: the skill names the project scripts verify runs without asking', () => {
  const skill = fs.readFileSync(new URL('../../plugins/kit/skills/verify/SKILL.md', import.meta.url), 'utf8');
  assert.match(skill, /runs the project's own `typecheck`, `test:browser` \(or `test:e2e`, `e2e`\) and `lint` scripts when they exist, without asking/);
});

// ---------- security-trigger-wider (loose end L53; spec: quality-gates "Security review only for risky changes") ----------
import { newPackages, riskyCode } from '../../plugins/kit/scripts/verify.mjs';

test('quality-gates: Risky file names - payments, browser security and admin need the review', () => {
  for (const f of ['src/lib/stripe.ts', 'app/billing/page.tsx', 'src/payments/refund.ts', 'app/checkout/page.tsx', 'app/hooks/webhook.ts', 'src/lib/cookies.ts', 'src/middleware/cors.ts', 'src/lib/csrf.ts', 'src/lib/jwt.ts', 'src/lib/crypto.ts', 'src/config/security.ts', 'app/admin/users/page.tsx', 'src/components/AdminTable.tsx']) {
    assert.equal(securityNeed([f], null).needed, true, f);
  }
  for (const f of ['src/components/Card.tsx', 'src/hooks/useTokens.ts', 'src/styles/checkbox.css', 'src/features/author/name.tsx']) {
    assert.equal(securityNeed([f], null).needed, false, f);
  }
});

test('quality-gates: CI and deploy files - workflows, Dockerfile and compose files need the review', () => {
  for (const f of ['.github/workflows/ci.yml', 'Dockerfile', 'docker/Dockerfile.prod', 'docker-compose.yml', 'compose.yaml']) {
    const n = securityNeed([f], null);
    assert.equal(n.needed, true, f);
    assert.match(n.why, new RegExp(f.replace(/[.]/g, '\\.')), f);
  }
});

test('quality-gates: New package - a new dependency is named, a version bump and a new script are not', () => {
  const d = project({ scripts: { test: 'x' } });
  w(d, 'package.json', JSON.stringify({ scripts: { test: 'x' }, dependencies: { react: '18.0.0' }, devDependencies: { vitest: '1.0.0' } }));
  g(d, 'add', '.'); g(d, 'commit', '-qm', 'deps');
  g(d, 'checkout', '-q', '-b', 'feature');
  w(d, 'package.json', JSON.stringify({ scripts: { test: 'x', lint: 'y' }, dependencies: { react: '19.0.0', 'left-pad': '1.0.0' }, devDependencies: { vitest: '1.0.0', tsx: '4.0.0' } }));
  assert.deepEqual(newPackages(d, 'add-x', ['package.json']), ['left-pad', 'tsx']);
  const n = securityNeed(['package.json'], null, { newPackages: newPackages(d, 'add-x', ['package.json']) });
  assert.equal(n.needed, true);
  assert.match(n.why, /new package: left-pad, tsx/);
  w(d, 'package.json', JSON.stringify({ scripts: { test: 'x', lint: 'y' }, dependencies: { react: '19.0.0' }, devDependencies: { vitest: '2.0.0' } }));
  assert.deepEqual(newPackages(d, 'add-x', ['package.json']), []);
  assert.equal(securityNeed(['package.json'], null, { newPackages: [] }).needed, false);
});

test('quality-gates: New package - a new package.json counts all its dependencies, unreadable JSON means needed', () => {
  const d = project();
  g(d, 'checkout', '-q', '-b', 'feature');
  w(d, 'apps/web/package.json', JSON.stringify({ dependencies: { next: '15.0.0' } }));
  assert.deepEqual(newPackages(d, 'add-x', ['apps/web/package.json']), ['next']);
  w(d, 'package.json', '{ not json');
  assert.deepEqual(newPackages(d, 'add-x', ['package.json']), [`couldn't read package.json`]);
  assert.equal(securityNeed(['package.json'], null, { newPackages: newPackages(d, 'add-x', ['package.json']) }).needed, true);
});

test('quality-gates: Risky code in an ordinary file - added lines count, removed lines, tests and Markdown do not', () => {
  const d = project();
  w(d, 'src/components/Card.tsx', 'export const Card = () => null;\nel.innerHTML = old;\n');
  g(d, 'add', '.'); g(d, 'commit', '-qm', 'card');
  g(d, 'checkout', '-q', '-b', 'feature');
  w(d, 'src/components/Card.tsx', 'export const Card = () => null;\nconst m = re.exec(s);\n');
  assert.deepEqual(riskyCode(d, 'add-x', ['src/components/Card.tsx']), [], 'a removed innerHTML and regex.exec( do not count');
  w(d, 'src/components/Card.tsx', 'export const Card = () => null;\nel.innerHTML = html;\n');
  w(d, 'src/lib/run.ts', 'import { execSync } from "node:child_process";\n');
  w(d, 'tests/card.test.ts', 'eval("1");\n');
  w(d, 'docs/notes.md', 'use dangerouslySetInnerHTML carefully\n');
  const changed = ['docs/notes.md', 'src/components/Card.tsx', 'src/lib/run.ts', 'tests/card.test.ts'];
  const r = riskyCode(d, 'add-x', changed);
  assert.deepEqual(r, ['innerHTML in src/components/Card.tsx', 'child_process in src/lib/run.ts']);
  const n = securityNeed(['src/components/Card.tsx'], null, { riskyCode: r });
  assert.equal(n.needed, true);
  assert.match(n.why, /risky code: innerHTML in src\/components\/Card\.tsx/);
  assert.ok(!n.why.includes(';'), 'the reason has no semicolons');
});

test('quality-gates: Safety rated high - needed whatever the files, and the run puts every reason in why', () => {
  assert.equal(securityNeed(['src/styles/a.css'], { ratings: { safety: { level: 'high' } } }).needed, true);
  const d = branchProject();
  w(d, 'src/components/Card.tsx', 'export const Card = () => eval("x");\n');
  w(d, 'package.json', JSON.stringify({ scripts: { test: 'x' }, dependencies: { 'left-pad': '1.0.0' } }));
  const s = runVerify({ dir: d, change: 'add-x', registry, run: runner({}) });
  assert.equal(s.reviews.security, undefined, 'needed, so no not-needed record');
  assert.match(s.securityNeed.why, /new package: left-pad/);
  assert.match(s.securityNeed.why, /risky code: eval\( in src\/components\/Card\.tsx/);
});

// ---------- security-trigger-wider review fixes (tests written before the fixes) ----------
import { changedFiles as changedFilesOf } from '../../plugins/kit/scripts/verify.mjs';

test('review fix V1-V3: pattern names keep their space, prefix Dockerfiles count, unreadable package.json has its own reason', () => {
  const d = project();
  g(d, 'checkout', '-q', '-b', 'feature');
  w(d, 'src/a.js', 'const f = new  Function ("x");\ndocument.write ("y");\n');
  assert.deepEqual(riskyCode(d, 'add-x', ['src/a.js']), ['new Function( in src/a.js', 'document.write( in src/a.js']);
  for (const f of ['prod.Dockerfile', 'docker/api.dockerfile']) assert.equal(securityNeed([f], null).needed, true, f);
  const n = securityNeed(['package.json'], null, { newPackages: ["couldn't read package.json", 'left-pad'] });
  assert.match(n.why, /new package: left-pad\. couldn't read package\.json/);
});

test('review fix C2: mnemonic or no diff prefix, and quoted non-ASCII paths, still find risky lines', () => {
  for (const cfg of [['diff.mnemonicPrefix', 'true'], ['diff.noprefix', 'true']]) {
    const d = project();
    g(d, 'config', ...cfg);
    w(d, 'src/Card.tsx', 'export const Card = 1;\n');
    w(d, 'src/café/a.js', 'export const a = 1;\n');
    g(d, 'add', '.'); g(d, 'commit', '-qm', 'card');
    g(d, 'checkout', '-q', '-b', 'feature');
    w(d, 'src/Card.tsx', 'export const Card = 1;\nel.innerHTML = x;\n');
    w(d, 'src/café/a.js', 'export const a = eval("1");\n');
    g(d, 'add', '.'); g(d, 'commit', '-qm', 'risky');
    const changed = changedFilesOf(d, 'add-x');
    assert.ok(changed.includes('src/café/a.js'), `unquoted path in ${JSON.stringify(changed)}`);
    assert.deepEqual(riskyCode(d, 'add-x', changed), ['innerHTML in src/Card.tsx', 'eval( in src/café/a.js'], cfg.join('='));
  }
});

test('review fix C3: a project in a subfolder reads its package.json and new files from the right place', () => {
  const d = project();
  w(d, 'apps/web/package.json', JSON.stringify({ dependencies: { react: '19.0.0' } }));
  g(d, 'add', '.'); g(d, 'commit', '-qm', 'web');
  g(d, 'checkout', '-q', '-b', 'feature');
  w(d, 'apps/web/package.json', JSON.stringify({ dependencies: { react: '19.0.0', 'left-pad': '1.0.0' } }));
  w(d, 'apps/web/src/run.ts', 'eval("x");\n');
  const sub = path.join(d, 'apps/web');
  const changed = changedFilesOf(sub, 'add-x');
  assert.deepEqual(newPackages(sub, 'add-x', changed), ['left-pad']);
  assert.deepEqual(riskyCode(sub, 'add-x', changed), ['eval( in apps/web/src/run.ts']);
});

test('review fix C4: an added line that starts with ++ does not hide the lines after it', () => {
  const d = project();
  w(d, 'src/t.js', 'export const t = 1;\n');
  g(d, 'add', '.'); g(d, 'commit', '-qm', 't');
  g(d, 'checkout', '-q', '-b', 'feature');
  w(d, 'src/t.js', 'export const t = `\n++ /dev/null\n`;\neval(t);\n');
  assert.deepEqual(riskyCode(d, 'add-x', ['src/t.js']), ['eval( in src/t.js']);
});

test('review fix C1: when git cannot give the diff, the scan says so and the review is needed', () => {
  const d = project();
  g(d, 'checkout', '-q', '-b', 'feature');
  w(d, 'src/a.js', 'export const a = 1;\n');
  const r = riskyCode(d, 'add-x', ['src/a.js'], 'no-such-commit');
  assert.deepEqual(r, ["couldn't scan the added lines"]);
  assert.equal(securityNeed(['src/a.js'], null, { riskyCode: r }).needed, true);
});

test('review fix C5, C6, S2: a big new file is named, no base compares with HEAD, a symlinked package.json is not followed', () => {
  const d = project();
  w(d, 'package.json', JSON.stringify({ scripts: { test: 'x' }, dependencies: { react: '19.0.0' } }));
  g(d, 'add', '.'); g(d, 'commit', '-qm', 'deps');
  w(d, 'package.json', JSON.stringify({ scripts: { test: 'x' }, dependencies: { react: '19.0.0', 'left-pad': '1.0.0' } }));
  assert.deepEqual(newPackages(d, 'add-x', ['package.json'], null), ['left-pad'], 'no base: HEAD is the comparison');
  w(d, 'src/big.js', `${'// filler line\n'.repeat(20000)}`);
  assert.deepEqual(riskyCode(d, 'add-x', ['src/big.js']), ['src/big.js too big to scan']);
  try { fs.symlinkSync(path.join(d, 'package.json'), path.join(d, 'apps-package.json')); } catch { return; } // no symlink rights (Windows)
  fs.mkdirSync(path.join(d, 'apps'), { recursive: true });
  fs.renameSync(path.join(d, 'apps-package.json'), path.join(d, 'apps/package.json'));
  assert.deepEqual(newPackages(d, 'add-x', ['apps/package.json']), ["couldn't read apps/package.json"]);
});

// ---------- verify-repeat-failed-only (issue #5) ----------
const fourScripts = () => project({ scripts: { test: 'x', typecheck: 'y', 'test:browser': 'z', lint: 'l' } });
const reportOf = d => fs.readFileSync(path.join(d, 'openspec/changes/add-x/verify.md'), 'utf8');

test('quality-gates: Earlier run failed (only the script that failed, or ran out of time, runs again)', () => {
  for (const [bad, what] of [[{ status: 1, out: 'flaky' }, 'failed'], [{ status: 1, timedOut: true, out: '' }, 'ran out of time']]) {
    const d = fourScripts();
    runVerify({ dir: d, change: 'add-x', registry: registry2, run: cmd => (cmd.endsWith('test:browser') ? bad : { status: 0, out: '' }) });
    assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'fail');
    const still = counting({ 'test:browser': 1 });
    runVerify({ dir: d, change: 'add-x', registry: registry2, run: still });
    assert.deepEqual(still.calls, ['npm run test:browser'], what);
    assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'fail', 'a second failure still blocks');
    const good = counting();
    runVerify({ dir: d, change: 'add-x', registry: registry2, run: good });
    assert.deepEqual(good.calls, ['npm run test:browser'], what);
    assert.equal(verifyStatus({ dir: d, change: 'add-x' }).status, 'pass');
  }
});

test('quality-gates: Code changed (after a failure, changed code and --fresh repeat every script)', () => {
  const all = ['npm run test', 'npm run typecheck', 'npm run test:browser', 'npm run lint'];
  const d = fourScripts();
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: runner({ 'test:browser': 1 }) });
  const fresh = counting({ 'test:browser': 1 });
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: fresh, fresh: true });
  assert.deepEqual(fresh.calls, all);
  w(d, 'src/a.ts', 'export const a = 1;\n');
  const changed = counting();
  const s = runVerify({ dir: d, change: 'add-x', registry: registry2, run: changed });
  assert.deepEqual(changed.calls, all);
  assert.ok(s.tests.every(t => !t.failedFirst), 'a pass after a fix is not a flaky test');
});

test('quality-gates: Passed on a repeat (the report says so until the code changes, also after --fresh)', () => {
  const d = fourScripts();
  const go = (results, o = {}) => runVerify({ dir: d, change: 'add-x', registry: registry2, run: runner(results), ...o });
  const note = /\| test:browser \| yes \| pass \(failed first, passed on a repeat: same code\)/;
  go({ 'test:browser': 1 });
  assert.doesNotMatch(reportOf(d), /failed first/);
  const s = go({});
  assert.equal(s.tests.find(t => t.script === 'test:browser').result, 'pass', 'the result other readers use stays pass');
  assert.match(reportOf(d), note);
  assert.equal(reportOf(d).match(/failed first/g).length, 1, 'only the script that failed');
  go({});
  assert.match(reportOf(d), note, 'still there when reused');
  go({}, { fresh: true });
  assert.match(reportOf(d), note, 'still there after --fresh');
  w(d, 'src/a.ts', 'export const a = 1;\n');
  go({});
  assert.doesNotMatch(reportOf(d), /failed first/);
});

test('quality-gates: a script that ran out of time first and passed on a repeat says that', () => {
  const d = fourScripts();
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: cmd => (cmd.endsWith('test:browser') ? { status: 1, timedOut: true, out: '' } : { status: 0, out: '' }) });
  runVerify({ dir: d, change: 'add-x', registry: registry2, run: runner({}) });
  assert.match(reportOf(d), /\| test:browser \| yes \| pass \(ran out of time first, passed on a repeat: same code\)/);
});

test('quality-gates: a failed optional script runs again on the same code, and stays advisory', () => {
  const d = project({ scripts: { test: 'x', 'test:integration': 'y' } });
  runVerify({ dir: d, change: 'add-x', registry, run: runner({ 'test:integration': 2 }) });
  const again = counting({ 'test:integration': 2 });
  const s = runVerify({ dir: d, change: 'add-x', registry, run: again });
  assert.deepEqual(again.calls, ['npm run test:integration']);
  assert.ok(s.items.some(i => i.id === 'T:test:integration' && i.level === 'ADVISORY'));
  assert.equal(verifyResult(s), 'pass');
});
