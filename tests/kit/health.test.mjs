import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as h from '../../plugins/kit/scripts/health.mjs';
import { runVerify } from '../../plugins/kit/scripts/verify.mjs';
import { tmpDir } from '../../tools/test-root.mjs';
import { saveReportsSetting } from '../../plugins/kit/scripts/report.mjs';

const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
const DAY = 86400;
const T0 = 1765000000; // a fixed start time, so commit dates are under the test's control
function repo() {
  const d = tmpDir('kit-health-');
  w(d, '.claude/kit.json', '{"project_type":"none"}');
  return d;
}
const gitAt = (d, t) => (...a) => {
  const env = { ...process.env, GIT_AUTHOR_DATE: `@${t} +0000`, GIT_COMMITTER_DATE: `@${t} +0000` };
  const r = spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: d, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `${a.join(' ')}: ${r.stderr}`);
  return r.stdout;
};
const commitAt = (d, t, msg) => { const g = gitAt(d, t); g('add', '-A'); g('commit', '-q', '--allow-empty', '-m', msg); };
const linesOf = (k, prefix = 'line') => Array.from({ length: k }, (_, i) => `${prefix} ${i}`).join('\n') + '\n';
const noRunner = () => { throw new Error('nothing should run'); };
const reg = { project_types: { none: { tests: [{ script: 'test', required: false }], missing_required: 'advisory', advisory: [] } } };

// ---------- 1.1 what counts as code ----------

test('code files: lockfiles, images, the knowledge folder, .claude and generated folders are left out', () => {
  const d = repo();
  w(d, '.claude/kit.json', '{"project_type":"none","knowledge_dir":"notes"}');
  const skip = h.notCodeDirs(d);
  for (const f of ['src/a.ts', 'app/page.tsx', 'styles/x.css', 'scripts/run.mjs', 'tests/a.test.mjs']) assert.equal(h.isCode(f, skip), true, f);
  for (const f of ['package-lock.json', 'public/logo.png', 'notes/prds/x.md', 'openspec/specs/a/spec.md', '.claude/hooks/x.mjs', 'node_modules/a/index.js', 'dist/bundle.js', 'README.md', 'vendor.min.js'])
    assert.equal(h.isCode(f, skip), false, f);
});

// ---------- 1.2 lights ----------

test('project-health: Project without npm or limits', () => {
  const d = repo();
  const ls = h.lights(d, { run: noRunner, hasGit: false });
  const by = n => ls.find(l => l.name === n);
  for (const n of ['Tests', 'Smoke test', 'Dependency audit', 'Size limit', 'Test time budget']) assert.equal(by(n).state, 'not set', n);
  assert.match(by('Tests').evidence, /no package\.json/);
  assert.equal(ls.some(l => l.state === 'fail'), false);
});

test('project-health: Failing tests', () => {
  const d = repo();
  w(d, 'package.json', '{"scripts":{"test":"x"}}');
  const ls = h.lights(d, { run: cmd => (cmd === 'npm test' ? { status: 1, out: 'boom: 2 failed' } : { status: 0, out: '' }), hasGit: false });
  assert.equal(ls.find(l => l.name === 'Tests').state, 'fail');
  assert.match(ls.find(l => l.name === 'Tests').evidence, /exit 1.*boom/);
  const m = { date: '2026-12-19', commit: null, git: false, lights: ls, trends: null, hotspots: null };
  assert.match(h.render(m, null, null), /Overall: needs attention\.\*\* Failing: Tests/);
});

test('project-health: Limits set', () => {
  const d = repo();
  w(d, '.claude/kit.json', '{"project_type":"none","health":{"max_lines":100,"test_budget_seconds":60}}');
  w(d, 'package.json', '{"scripts":{"test":"x"}}');
  const ls = h.lights(d, { run: () => ({ status: 0, out: '', seconds: 90 }), hasGit: false, codeLines: new Map([['src/big.ts', 250], ['src/small.ts', 20]]) });
  assert.match(ls.find(l => l.name === 'Size limit').evidence, /1 code file\(s\) over 100 lines: src\/big\.ts \(250\)/);
  assert.equal(ls.find(l => l.name === 'Size limit').state, 'fail');
  assert.equal(ls.find(l => l.name === 'Test time budget').state, 'fail');
  assert.match(ls.find(l => l.name === 'Test time budget').evidence, /90 s, budget 60 s/);
});

test('project-health: Audit turned off', () => {
  const d = repo();
  w(d, '.claude/kit.json', '{"project_type":"none","health":{"audit":false}}');
  w(d, 'package.json', '{"scripts":{}}'); w(d, 'package-lock.json', '{}');
  const ran = [];
  const ls = h.lights(d, { run: cmd => { ran.push(cmd); return { status: 0, out: '' }; }, hasGit: false });
  assert.match(ls.find(l => l.name === 'Dependency audit').evidence, /turned off/);
  assert.equal(ran.some(c => /audit/.test(c)), false);
});

test('dependency audit: high findings fail, and the light says it went online', () => {
  const d = repo();
  w(d, 'package.json', '{"scripts":{}}'); w(d, 'package-lock.json', '{}');
  const audit = JSON.stringify({ metadata: { vulnerabilities: { critical: 0, high: 2, moderate: 1, low: 0 } } });
  const ls = h.lights(d, { run: () => ({ status: 1, out: audit }), hasGit: false });
  const a = ls.find(l => l.name === 'Dependency audit');
  assert.equal(a.state, 'fail');
  assert.match(a.evidence, /online.*2 high/);
});

test('project-health: Tests reused from verify', () => {
  const d = repo(); const g = gitAt(d, T0);
  w(d, 'package.json', '{"scripts":{"test":"x"}}'); w(d, 'src/a.js', 'x\n'); w(d, 'openspec/changes/add-x/proposal.md', '# P\n');
  g('init', '-q'); commitAt(d, T0, 'base');
  runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  const ls = h.lights(d, { run: noRunner, hasGit: true });
  assert.equal(ls.find(l => l.name === 'Tests').state, 'pass');
  assert.match(ls.find(l => l.name === 'Tests').evidence, /passed in \/kit:verify of add-x/);
  w(d, 'src/a.js', 'y\n'); // code changed: no reuse, so the tests run
  const ran = [];
  h.lights(d, { run: cmd => { ran.push(cmd); return { status: 0, out: '' }; }, hasGit: true });
  assert.ok(ran.includes('npm test'));
});

test('verify light: older changes before the first report are noted, a recent one without a report fails', () => {
  const d = repo();
  const report = '<!-- kit-verify-data {"change":"x","items":[],"overrides":[],"tests":[]} -->\n';
  w(d, 'openspec/changes/archive/2026-12-01-old/proposal.md', '# P\n');
  w(d, 'openspec/changes/archive/2026-12-05-checked/verify.md', report);
  w(d, 'openspec/changes/archive/2026-12-10-unchecked/proposal.md', '# P\n');
  const v = h.lights(d, { run: noRunner, hasGit: false, today: '2026-12-19' }).find(l => l.name === 'Verify reports');
  assert.equal(v.state, 'fail');
  assert.match(v.evidence, /1 of 3 .*\(1 archived before the first verify report\).*2026-12-10-unchecked/);
});

// ---------- 1.3 growth ----------

test('project-health: No tags and short history', () => {
  const d = repo(); const g = gitAt(d, T0);
  g('init', '-q'); w(d, 'src/a.js', linesOf(10)); commitAt(d, T0, 'one');
  w(d, 'src/b.js', linesOf(5)); commitAt(d, T0 + 40 * DAY, 'two');
  const gr = h.growth(d, h.notCodeDirs(d));
  assert.match(gr.baseline, /since the first commit/);
  assert.deepEqual(gr.code, { then: 10, now: 15 });
});

test('growth: a tag with the same code as now is skipped for the last release that differs', () => {
  const d = repo(); const g = gitAt(d, T0);
  g('init', '-q'); w(d, 'src/a.js', linesOf(10)); commitAt(d, T0, 'one'); g('tag', 'v1');
  w(d, 'src/a.js', linesOf(12)); commitAt(d, T0 + DAY, 'two'); g('tag', 'v2');
  w(d, 'README.md', 'docs\n'); commitAt(d, T0 + 2 * DAY, 'docs only');
  const gr = h.growth(d, h.notCodeDirs(d));
  assert.match(gr.baseline, /since v1/);
  assert.deepEqual(gr.code, { then: 10, now: 12 });
});

// ---------- 1.4 came back ----------

/** A change that adds src/feature.js (40 lines), archived a day later; returns the archive time. */
function changeWithArchive(d) {
  const g = gitAt(d, T0);
  g('init', '-q'); w(d, 'src/other.js', linesOf(5, 'other')); commitAt(d, T0, 'base');
  w(d, 'openspec/changes/add-feature/proposal.md', '# P\n'); commitAt(d, T0 + DAY, 'plan');
  w(d, 'src/feature.js', linesOf(40, 'feature')); commitAt(d, T0 + 2 * DAY, 'build');
  fs.mkdirSync(path.join(d, 'openspec/changes/archive'), { recursive: true });
  fs.renameSync(path.join(d, 'openspec/changes/add-feature'), path.join(d, 'openspec/changes/archive/2026-12-01-add-feature'));
  commitAt(d, T0 + 3 * DAY, 'archive');
  return T0 + 3 * DAY;
}

test('project-health: Same files are not enough', async () => {
  const d = repo(); const t = changeWithArchive(d);
  fs.appendFileSync(path.join(d, 'src/feature.js'), linesOf(30, 'more')); commitAt(d, t + 5 * DAY, 'another change, same file');
  const cb = await h.cameBack(d, h.notCodeDirs(d));
  assert.equal(cb.measured, 1);
  assert.deepEqual(cb.back, []);
});

test('project-health: Lines rewritten', async () => {
  const d = repo(); const t = changeWithArchive(d);
  w(d, 'src/feature.js', linesOf(30, 'rewritten') + linesOf(10, 'feature').split('\n').slice(30).join('\n')); // most lines replaced
  commitAt(d, t + 5 * DAY, 'rewrite');
  const cb = await h.cameBack(d, h.notCodeDirs(d));
  assert.equal(cb.back.length, 1);
  assert.equal(cb.back[0].change, '2026-12-01-add-feature');
  assert.ok(cb.back[0].rewritten >= 30, JSON.stringify(cb.back[0]));
  const m = await h.measure(d, { noRun: true, today: '2026-12-19' });
  assert.match(h.render(m, null, null), /2026-12-01-add-feature \(\d+ of 40 lines\)/);
});

test('came back: rewrites after the 30-day window do not count', async () => {
  const d = repo(); const t = changeWithArchive(d);
  w(d, 'src/feature.js', linesOf(40, 'late')); commitAt(d, t + 45 * DAY, 'late rewrite');
  const cb = await h.cameBack(d, h.notCodeDirs(d));
  assert.deepEqual(cb.back, []);
});

// ---------- 1.5 rewritten requirements ----------

test('project-health: Decisions that keep changing', () => {
  const d = repo();
  const delta = '## MODIFIED Requirements\n\n### Requirement: Menu layout\nText.\n';
  for (const n of ['2026-11-01-a', '2026-11-05-b', '2026-11-09-c']) w(d, `openspec/changes/archive/${n}/specs/tree/spec.md`, delta);
  w(d, 'openspec/changes/archive/2026-11-10-d/specs/tree/spec.md', '## ADDED Requirements\n\n### Requirement: Menu layout\nText.\n');
  assert.deepEqual(h.rewrittenRequirements(d), [{ name: 'tree: Menu layout', count: 3 }]);
});

// ---------- 1.6 hotspots ----------

test('project-health: Ranking', () => {
  const d = repo(); const g = gitAt(d, T0);
  g('init', '-q');
  for (let i = 0; i < 6; i++) { w(d, 'src/small.js', linesOf(10, `s${i}`)); if (i < 4) w(d, 'src/big.js', linesOf(200, `b${i}`)); w(d, 'tests/big.test.js', linesOf(500, `t${i}`)); commitAt(d, T0 + i * DAY, `c${i}`); }
  const hs = h.hotspots(d, h.notCodeDirs(d));
  assert.deepEqual(hs.map(x => x.file), ['src/big.js', 'src/small.js']); // test files are left out of the ranking
  assert.equal(hs[0].commits, 4); assert.equal(hs[0].lines, 200);
});

test('project-health: Time to refactor', async () => {
  const d = repo(); const t = changeWithArchive(d);
  w(d, 'src/feature.js', linesOf(40, 'rewritten')); commitAt(d, t + 5 * DAY, 'rewrite');
  w(d, 'openspec/changes/next-thing/tasks.md', '- [ ] 1.1 Change `src/feature.js` again\n'); commitAt(d, t + 6 * DAY, 'plan next');
  const m = await h.measure(d, { noRun: true });
  const hot = m.hotspots.find(x => x.file === 'src/feature.js');
  assert.equal(hot.refactor, true);
  assert.deepEqual(hot.activeChanges, ['next-thing']);
  assert.match(h.render(m, null, null), /\*\*time to refactor\*\*/);
});

// ---------- 1.7 repeatable ----------

test('project-health: Two runs, one commit', async () => {
  const d = repo(); changeWithArchive(d);
  const a = await h.measure(d, { noRun: true, today: '2026-12-19' }), b = await h.measure(d, { noRun: true, today: '2026-12-19' });
  assert.deepEqual(a.trends, b.trends);
  assert.deepEqual(a.hotspots, b.hotspots);
});

test('project-health: Not a git repository', async () => {
  const d = repo();
  const m = await h.measure(d, { noRun: true, today: '2026-12-19' });
  assert.equal(m.trends, null);
  const page = h.render(m, null, null);
  assert.match(page, /## Warning lights/);
  assert.match(page, /Trends\n\nNot measured: this folder is not a git repository/);
});

// ---------- 2. page ----------

const fakeMeasure = (over = {}) => ({
  date: '2026-12-19', commit: 'abc1234', git: true, codeLines: 1000,
  lights: [{ name: 'Tests', state: 'pass', evidence: 'ok' }],
  trends: { growth: { baseline: 'since v1', code: { then: 900, now: 1000 }, instructions: { then: 10, now: 12 } }, cameBack: { measured: 4, back: [], incomplete: false }, rewritten: Array.from({ length: 10 }, (_, i) => ({ name: `r${i}`, count: 3 })) },
  hotspots: [{ file: 'src/a.js', commits: 5, lines: 100, score: 500, test: false, cameBackIn: [], activeChanges: [], refactor: false }],
  ...over,
});

test('project-health: First run', async () => {
  const d = repo(); const g = gitAt(d, T0);
  w(d, 'src/a.js', 'x\n'); g('init', '-q'); commitAt(d, T0, 'base');
  const m = await h.measure(d, { noRun: true, today: '2026-12-19' });
  const r = h.writePage(d, m, { skipped: true, reason: 'you said no' });
  assert.equal(r.file, 'knowledge/health/2026-12-19.md');
  const page = fs.readFileSync(path.join(d, r.file), 'utf8');
  assert.match(page, /^# Health check \(2026-12-19\)\n\n\*\*Overall: green/);
  assert.match(page, /First check/);
  assert.match(page, /## AI review\n\nSkipped: you said no\./);
  const status = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: d, encoding: 'utf8' }).stdout.split('\n').filter(Boolean).map(l => l.slice(3)).sort();
  assert.deepEqual(status, ['.claude/kit.json', '.gitignore']); // the page itself is git-ignored (local by default)
});

test('project-health: Same day again', () => {
  const d = repo();
  h.writePage(d, fakeMeasure());
  const r = h.writePage(d, fakeMeasure({ commit: 'def5678' }));
  assert.equal(r.replaced, true);
  assert.deepEqual(fs.readdirSync(path.join(d, 'knowledge/health')), ['2026-12-19.md']);
  assert.match(fs.readFileSync(path.join(d, 'knowledge/health/2026-12-19.md'), 'utf8'), /Commit def5678/);
});

test('project-health: Better and worse', () => {
  const d = repo();
  h.writePage(d, fakeMeasure({ date: '2026-11-01' }));
  const worse = fakeMeasure({ lights: [{ name: 'Tests', state: 'fail', evidence: 'exit 1' }] });
  worse.trends.rewritten = Array.from({ length: 12 }, (_, i) => ({ name: `r${i}`, count: 3 }));
  h.writePage(d, worse);
  const page = fs.readFileSync(path.join(d, 'knowledge/health/2026-12-19.md'), 'utf8');
  assert.match(page, /Compared with 2026-11-01\.md/);
  assert.match(page, /Failing lights: 0 -> 1 \(worse\)/);
  assert.match(page, /Requirements rewritten 3\+ times: 10 -> 12 \(worse\)/);
  assert.match(page, /Newly failing: Tests/);
});

test('project-health: Re-run', () => {
  const d = repo();
  const f = (file, key, what, verdict = 'bug') => ({ file, line: 10, verdict, what, key });
  h.writePage(d, fakeMeasure({ date: '2026-11-01' }), { agents: 1, tokens: 50000, findings: [f('src/a.js', 'lock', 'lock not re-read'), f('src/b.js', 'swallow', 'error swallowed')] });
  h.writePage(d, fakeMeasure(), { agents: 1, tokens: 50000, findings: [f('src/b.js', 'swallow', 'error swallowed'), f('src/c.js', 'grid', 'grid not bounded', 'watch')] });
  const page = fs.readFileSync(path.join(d, 'knowledge/health/2026-12-19.md'), 'utf8');
  assert.match(page, /\[still open\] `src\/b\.js:10`: error swallowed/);
  assert.match(page, /\[new\] `src\/c\.js:10`: grid not bounded/);
  assert.match(page, /### Resolved since the last check\n\n- `src\/a\.js`: lock not re-read/);
  assert.match(page, /tech-debt-skill \(MIT/);
});

test('page data: a value containing --> cannot end the data comment early', () => {
  const d = repo();
  h.writePage(d, fakeMeasure(), { agents: 1, findings: [{ file: 'a.js', line: 1, verdict: 'bug', what: 'x --> y', key: 'k' }] });
  const back = h.readPage(path.join(d, 'knowledge/health/2026-12-19.md'));
  assert.equal(back.review.findings[0].what, 'x --> y');
});

test('project-health: Default', () => {
  const d = repo();
  w(d, '.gitignore', 'node_modules/\r\n');
  h.writePage(d, fakeMeasure());
  assert.equal(JSON.parse(fs.readFileSync(path.join(d, '.claude/kit.json'), 'utf8')).health.pages, 'local');
  const ign = fs.readFileSync(path.join(d, '.gitignore'), 'utf8');
  assert.match(ign, /node_modules\/\r\n\r\n# kit: health pages kept local.*\r\nknowledge\/health\/\r\n$/);
});

test('project-health: Committed', () => {
  const d = repo();
  h.setVisibility(d, 'local');
  const r = h.setVisibility(d, 'commit');
  assert.equal(r.gitignore, true);
  assert.doesNotMatch(fs.readFileSync(path.join(d, '.gitignore'), 'utf8'), /health/);
  h.writePage(d, fakeMeasure());
  assert.doesNotMatch(fs.readFileSync(path.join(d, '.gitignore'), 'utf8'), /health/); // the setting is kept
});

test('visibility: a custom knowledge folder is the one ignored', () => {
  const d = repo();
  w(d, '.claude/kit.json', '{"project_type":"none","knowledge_dir":"docs/kb"}');
  h.setVisibility(d, 'local');
  assert.match(fs.readFileSync(path.join(d, '.gitignore'), 'utf8'), /^docs\/kb\/health\/$/m);
});

// ---------- 3.2 review plan ----------

test('review plan: a small project is one agent, with the hotspots and the files its checks rely on', () => {
  const d = repo(); const g = gitAt(d, T0);
  w(d, 'src/a.js', linesOf(50)); w(d, 'vitest.config.ts', 'export default {}\n'); w(d, '.github/workflows/ci.yml', 'on: push\n');
  w(d, 'plugins/p/hooks/hooks.json', '{"hooks":{"PreToolUse":[{"hooks":[{"command":"node ${CLAUDE_PLUGIN_ROOT}/hooks/gate.mjs"}]}]}}'); w(d, 'plugins/p/hooks/gate.mjs', 'x\n');
  g('init', '-q'); commitAt(d, T0, 'base');
  const p = h.reviewPlan(d, { codeLines: 60, hotspots: [{ file: 'src/a.js' }] });
  assert.equal(p.agents, 1);
  assert.deepEqual(p.areas[0].files, ['src/a.js', '.github/workflows/ci.yml', 'plugins/p/hooks/gate.mjs', 'vitest.config.ts']);
  assert.ok(p.tokens.low >= 20000 && p.tokens.high === p.tokens.low * 2);
});

test('project-health: Large app', () => {
  const d = repo(); const g = gitAt(d, T0);
  for (const a of ['plans', 'notes', 'board', 'tree']) w(d, `src/${a}/main.ts`, linesOf(15000, a));
  w(d, 'scripts/x.mjs', linesOf(10));
  g('init', '-q'); commitAt(d, T0, 'base');
  const p = h.reviewPlan(d, { codeLines: 60010, hotspots: [{ file: 'src/plans/main.ts' }] });
  assert.equal(p.agents, 5);
  assert.deepEqual(p.areas.map(a => a.name).sort(), ['src/board', 'src/notes', 'src/plans', 'src/tree', 'the rest']);
  assert.ok(p.tokens.low > 100000);
});

test('reviewer lines are read into findings; other lines are kept apart', () => {
  const r = h.parseReview('src/cards.ts:86 | bug | the card is not read again after the lock | lock not reread\n- `src/x.ts:4 | fine | the deep nesting keeps order | nesting ok`\nsome chatter\nsrc/y.ts:9 | maybe | ? | k');
  assert.deepEqual(r.findings.map(f => [f.file, f.line, f.verdict, f.key]), [['src/cards.ts', 86, 'bug', 'lock not reread'], ['src/x.ts', 4, 'fine', 'nesting ok']]);
  assert.deepEqual(r.bad, ['some chatter', 'src/y.ts:9 | maybe | ? | k']);
  assert.equal(h.parseReview('Nothing worth raising.').nothing, true);
});

// ---------- verify findings (spec review) ----------

test('growth: a single tag on HEAD is still named, with no code changed since', () => {
  const d = repo(); const g = gitAt(d, T0);
  g('init', '-q'); w(d, 'src/a.js', linesOf(10)); commitAt(d, T0, 'one');
  w(d, 'src/a.js', linesOf(12)); commitAt(d, T0 + 100 * DAY, 'two'); g('tag', 'v1');
  const gr = h.growth(d, h.notCodeDirs(d));
  assert.match(gr.baseline, /since v1 \(no code changed since that release\)/);
  assert.deepEqual(gr.code, { then: 12, now: 12 });
});

test('project-health: Measured part is repeatable - at the time limit came back is "not measured", never a partial count', async () => {
  const d = repo(); changeWithArchive(d);
  const cb = await h.cameBack(d, h.notCodeDirs(d), { budgetMs: -1 });
  assert.deepEqual(cb, { measured: null, back: [], incomplete: true });
  const m = fakeMeasure(); m.trends.cameBack = cb;
  assert.match(h.render(m, null, null), /Changes that came back \| not measured: it took more than 60 seconds/);
});

test('project-health: Committed - "commit" set by hand removes the earlier local block on the next page', () => {
  const d = repo();
  h.writePage(d, fakeMeasure({ date: '2026-12-01' }));
  assert.match(fs.readFileSync(path.join(d, '.gitignore'), 'utf8'), /knowledge\/health\//);
  w(d, '.claude/kit.json', JSON.stringify({ project_type: 'none', health: { pages: 'commit' } }));
  h.writePage(d, fakeMeasure());
  assert.doesNotMatch(fs.readFileSync(path.join(d, '.gitignore'), 'utf8'), /health/);
});

test('project-health: Audit turned off - says so even without a lockfile', () => {
  const d = repo();
  w(d, '.claude/kit.json', '{"project_type":"none","health":{"audit":false}}');
  assert.match(h.lights(d, { run: noRunner, hasGit: false }).find(l => l.name === 'Dependency audit').evidence, /turned off/);
});

test('one page a day: a page for today with a longer name is the one replaced', () => {
  const d = repo();
  w(d, 'knowledge/health/2026-12-19-by-hand.md', '# old\n');
  const r = h.writePage(d, fakeMeasure());
  assert.equal(r.file, 'knowledge/health/2026-12-19-by-hand.md');
  assert.equal(r.replaced, true);
  assert.deepEqual(fs.readdirSync(path.join(d, 'knowledge/health')), ['2026-12-19-by-hand.md']);
});

test('a knowledge folder outside the project: the page and its ignore line agree, inside the project', () => {
  const d = repo();
  w(d, '.claude/kit.json', '{"project_type":"none","knowledge_dir":"../elsewhere"}');
  const r = h.writePage(d, fakeMeasure());
  assert.equal(r.file, 'knowledge/health/2026-12-19.md');
  assert.match(fs.readFileSync(path.join(d, '.gitignore'), 'utf8'), /^knowledge\/health\/$/m);
});

test('test budget with an old verify report that has no test time: "not set" with a reason, never fail', () => {
  const d = repo(); const g = gitAt(d, T0);
  w(d, '.claude/kit.json', '{"project_type":"none","health":{"test_budget_seconds":60}}');
  w(d, 'package.json', '{"scripts":{"test":"x"}}'); w(d, 'src/a.js', 'x\n'); w(d, 'openspec/changes/add-x/proposal.md', '# P\n');
  g('init', '-q'); commitAt(d, T0, 'base');
  runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  const f = path.join(d, 'openspec/changes/add-x/verify.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/,"seconds":\d+/g, ''));
  const b = h.lights(d, { run: noRunner, hasGit: true }).find(l => l.name === 'Test time budget');
  assert.deepEqual([b.state, b.evidence], ['not set', 'no test time measured']);
});

// ---------- verify findings (code review) ----------

test('settings: a kit.json with a BOM is read, and a broken one is never written over', () => {
  const d = repo();
  w(d, '.claude/kit.json', '\uFEFF{"project_type":"none","knowledge_dir":"kb","health":{"pages":"commit"}}');
  assert.equal(h.settings(d).pages, 'commit');
  w(d, '.claude/kit.json', '{"knowledge_dir":"kb",}');
  assert.throws(() => h.setVisibility(d, 'local'), /isn't valid JSON/);
  assert.equal(fs.readFileSync(path.join(d, '.claude/kit.json'), 'utf8'), '{"knowledge_dir":"kb",}');
  assert.throws(() => saveReportsSetting(d, 'local'), /isn't valid JSON/);
});

test('dependency audit: npm notices after the JSON do not hide the result', () => {
  const d = repo();
  w(d, 'package.json', '{"scripts":{}}'); w(d, 'package-lock.json', '{}');
  const out = JSON.stringify({ metadata: { vulnerabilities: { critical: 0, high: 0, moderate: 1, low: 0 } } }, null, 2) + '\nnpm notice New minor version of npm available! 10.1 -> 10.2\n';
  const a = h.lights(d, { run: () => ({ status: 0, out }), hasGit: false }).find(l => l.name === 'Dependency audit');
  assert.equal(a.state, 'pass');
  assert.match(a.evidence, /1 moderate/);
});

test('came back: a change merged after the window is not counted against a commit that never held it', async () => {
  const d = repo(); const g = gitAt(d, T0);
  g('init', '-q', '-b', 'main'); w(d, 'src/other.js', linesOf(5, 'o')); commitAt(d, T0, 'base');
  g('checkout', '-qb', 'feature');
  w(d, 'openspec/changes/add-feature/proposal.md', '# P\n'); commitAt(d, T0 + DAY, 'plan');
  w(d, 'src/feature.js', linesOf(40, 'feature')); commitAt(d, T0 + 2 * DAY, 'build');
  fs.mkdirSync(path.join(d, 'openspec/changes/archive'), { recursive: true });
  fs.renameSync(path.join(d, 'openspec/changes/add-feature'), path.join(d, 'openspec/changes/archive/2026-12-01-add-feature'));
  commitAt(d, T0 + 3 * DAY, 'archive');
  g('checkout', '-q', 'main');
  for (let i = 1; i < 30; i += 7) { w(d, 'src/other.js', linesOf(5, `o${i}`)); commitAt(d, T0 + 3 * DAY + i * DAY, `main ${i}`); }
  gitAt(d, T0 + 45 * DAY)('merge', '-q', '--no-ff', '-m', 'merge late', 'feature');
  const cb = await h.cameBack(d, h.notCodeDirs(d));
  assert.deepEqual(cb.back, []);
});

test('review plan: hook scripts named with ${CLAUDE_PLUGIN_ROOT} outside the hooks folder are reviewed', () => {
  const d = repo(); const g = gitAt(d, T0);
  w(d, 'plugins/p/hooks/hooks.json', '{"hooks":{"PreToolUse":[{"hooks":[{"command":"node \\"${CLAUDE_PLUGIN_ROOT}/scripts/archive-check.mjs\\""}]}]}}');
  w(d, 'plugins/p/scripts/archive-check.mjs', 'x\n');
  g('init', '-q'); commitAt(d, T0, 'base');
  assert.deepEqual(h.checkFiles(d), ['plugins/p/scripts/archive-check.mjs']);
});
