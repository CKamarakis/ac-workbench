// kit-close D7 (spec: change-reports "Reports local by default", "Local reports stay out of git").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { keep, repoVisibility, saveReportsSetting, trackedReports, LOCAL_IGNORE } from '../../plugins/kit/scripts/report.mjs';
import { build, reportsSetting } from '../../plugins/kit/scripts/docs.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
const git = (d, ...a) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: d, encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim(); };
const DRAFT = '---\nchange: b-ui\ndate: 2026-12-06\nmode: short\ncategories: Fix\n---\n# A UI fix\n\n## What\nFixed it.\n\n## Why\nIt was broken.\n\n## You should know\n- Nothing new.\n\n## Still open\nNothing.\n\n## How it was checked\nnpm test.\n\n## Capabilities\nNone: this change touched no spec.\n';
/** A git project with an archived change b-ui (archived changes need no verify) and a draft. */
function project({ origin = true } = {}) {
  const d = tmpDir('kit-vis-');
  git(d, 'init', '-q', '-b', 'main');
  if (origin) git(d, 'remote', 'add', 'origin', 'https://github.com/someone/app.git');
  w(d, 'openspec/changes/archive/2026-12-05-b-ui/proposal.md', '# P\n');
  w(d, 'draft.md', DRAFT);
  return d;
}
const gh = visibility => (cmd, args) => (args[0] === 'repo' ? { status: 0, stdout: `${visibility}\n`, stderr: '' } : { status: 1, stdout: '', stderr: '' });

test('change-reports: First keep - local by default, report written, nothing asked', () => {
  const d = project();
  let asked = false;
  const r = keep({ dir: d, change: 'b-ui', file: 'draft.md', run: () => { asked = true; return { status: 0, stdout: 'PUBLIC' }; } });
  assert.equal(asked, false, 'no visibility lookup');
  assert.equal(r.rel, 'openspec/changes/archive/2026-12-05-b-ui/report.md');
  assert.equal(r.defaulted, true);
  assert.equal(reportsSetting(d), 'local');
  const ign = fs.readFileSync(path.join(d, '.gitignore'), 'utf8');
  for (const l of LOCAL_IGNORE) assert.ok(ign.includes(l), l);
  // the CLI says how to commit them instead
  const cli = spawnSync(process.execPath, [path.resolve('plugins/kit/scripts/report.mjs'), 'keep', '--dir', project(), '--change', 'b-ui', '--file', 'draft.md'], { encoding: 'utf8' });
  assert.match(cli.stdout, /kept local by default.*report\.mjs reports --set commit/);
});

test('change-reports: --reports commit on the first keep is saved as asked', () => {
  const d = project();
  const r = keep({ dir: d, change: 'b-ui', file: 'draft.md', reports: 'commit' });
  assert.equal(r.defaulted, false);
  assert.equal(reportsSetting(d), 'commit');
});

test('change-reports: Setting already saved - no visibility question', () => {
  const d = project();
  w(d, '.claude/kit.json', '{"project_type":"none","reports":"commit"}\n');
  let asked = false;
  keep({ dir: d, change: 'b-ui', file: 'draft.md', run: () => { asked = true; return { status: 0, stdout: 'PUBLIC' }; } });
  assert.equal(asked, false);
  // The rest of kit.json stays.
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, '.claude/kit.json'), 'utf8')), { project_type: 'none', reports: 'commit' });
});

test('change-reports: No GitHub remote - visibility unknown without running gh', () => {
  const d = project({ origin: false });
  assert.deepEqual(repoVisibility(d, () => { throw new Error('gh must not run without a remote'); }), { visibility: 'unknown', why: 'no origin remote' });
});

test('change-reports: Local reports in a project with living docs - out of git, no Reports tab, a local page', () => {
  const d = project();
  w(d, 'knowledge/docs/index.html', '');
  keep({ dir: d, change: 'b-ui', file: 'draft.md', reports: 'local' });
  const ign = fs.readFileSync(path.join(d, '.gitignore'), 'utf8');
  for (const l of LOCAL_IGNORE) assert.ok(ign.includes(l), l);
  // git ignores the report and the local page
  const status = git(d, 'status', '--porcelain', '-uall');
  assert.doesNotMatch(status, /report\.md/);
  const r = build({ dir: d });
  assert.equal(r.local, 'knowledge/reports/index.html');
  const page = fs.readFileSync(path.join(d, 'knowledge/docs/index.html'), 'utf8');
  assert.doesNotMatch(page, /data-tab="reports"/);
  assert.doesNotMatch(page, /A UI fix/);
  assert.match(fs.readFileSync(path.join(d, 'knowledge/reports/index.html'), 'utf8'), /A UI fix/);
  assert.doesNotMatch(git(d, 'status', '--porcelain', '-uall'), /knowledge\/reports/);
});

test('change-reports: Reports already in git - named when the user picks local; switching back removes the lines', () => {
  const d = project();
  w(d, 'openspec/changes/archive/2026-12-05-b-ui/report.md', DRAFT);
  w(d, 'openspec/changes/archive/2026-12-04-a-api/report.md', DRAFT.replace('b-ui', 'a-api'));
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'reports');
  const s = saveReportsSetting(d, 'local');
  assert.deepEqual(s.tracked.sort(), ['openspec/changes/archive/2026-12-04-a-api/report.md', 'openspec/changes/archive/2026-12-05-b-ui/report.md']);
  assert.deepEqual(trackedReports(d).length, 2, 'nothing is untracked without the user\'s yes');
  saveReportsSetting(d, 'commit');
  const ign = fs.readFileSync(path.join(d, '.gitignore'), 'utf8');
  for (const l of LOCAL_IGNORE) assert.ok(!ign.includes(l), l);
});

test('change-reports: switching to commit keeps a user line that matches a kit line, and CRLF endings', () => {
  const d = project();
  w(d, '.gitignore', 'node_modules/\r\nknowledge/reports/\r\n');
  saveReportsSetting(d, 'local');
  saveReportsSetting(d, 'commit');
  assert.equal(fs.readFileSync(path.join(d, '.gitignore'), 'utf8'), 'node_modules/\r\nknowledge/reports/\r\n');
});

test('change-reports: Draft refused first - a bad draft saves no setting', () => {
  const d = project();
  w(d, 'draft.md', DRAFT.replace('categories: Fix', 'categories: Bugfix'));
  assert.throws(() => keep({ dir: d, change: 'b-ui', file: 'draft.md', run: gh('PUBLIC') }), /unknown category: Bugfix/);
});

test('change-reports: a worktree reads the main checkout\'s reports setting', () => {
  const d = project();
  w(d, 'a.txt', 'a\n');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'init');
  git(d, 'worktree', 'add', '-q', '.claude/worktrees/x', '-b', 'wt/x');
  w(d, '.claude/kit.json', '{"reports":"local"}\n'); // answered in the main checkout, not committed
  const wt = path.join(d, '.claude/worktrees/x');
  assert.equal(reportsSetting(wt), 'local');
  let asked = false;
  keep({ dir: wt, change: 'b-ui', file: 'draft.md', run: () => { asked = true; return { status: 0, stdout: 'PUBLIC' }; } });
  assert.equal(asked, false);
});

test('change-reports: a gh timeout is reported as a timeout, not as gh missing', () => {
  const d = project();
  const err = code => () => ({ status: null, error: Object.assign(new Error(code), { code }) });
  assert.equal(repoVisibility(d, err('ETIMEDOUT')).why, 'gh timed out');
  assert.equal(repoVisibility(d, err('ENOENT')).why, 'gh not found');
});
