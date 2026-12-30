import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { facts, question, flowQuestion, summary, lastArchived, ci, ciLines, unclosed, unclosedAll, unclosedLine, notNow } from '../../plugins/kit/scripts/close.mjs';
import { saveReportsSetting } from '../../plugins/kit/scripts/report.mjs';
import { addDecision, later } from '../../plugins/kit/scripts/decisions.mjs';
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
  if (verified === null) return; // no verify report: much faster, for tests that don't read it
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

test('change-close: Change not archived yet - close names the skipped steps and asks once, never stops', () => {
  const d = repo({ verified: false });
  const f = facts({ dir: d, change: 'add-x' });
  assert.equal(f.archived, false);
  assert.equal(f.stop, null);
  assert.deepEqual(f.skipped.map(s => s.step), ['verify', 'archive']);
  assert.equal(flowQuestion(f), "verify is fail and add-x isn't archived. Verify and archive first, or close anyway?");
});

test('change-close: Close anyway - the summary names the skipped steps under Left for you', () => {
  const d = repo({ verified: false });
  remote(d);
  const s = summary({ dir: d, change: 'add-x' });
  assert.ok(s.indexOf('Left for you:') > 0);
  assert.ok(s.includes('- verify is fail (/kit:verify add-x)'));
  assert.ok(s.includes("- add-x isn't archived (/openspec-archive-change add-x)"));
});

test('change-close: Small fix without a change - close works on the branch alone', () => {
  const d = tmpDir('kit-close-');
  git(d, 'init', '-q', '-b', 'main');
  w(d, 'a.txt', 'a\n');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'init');
  remote(d);
  git(d, 'checkout', '-q', '-b', 'fix-typo');
  git(d, 'push', '-q', '-u', 'origin', 'fix-typo');
  w(d, 'a.txt', 'b\n');
  git(d, 'commit', '-q', '-am', 'fix typo');
  const f = facts({ dir: d });
  assert.equal(f.change, null);
  assert.equal(f.pick, null);
  assert.deepEqual(f.skipped, []);
  assert.equal(flowQuestion(f), null);
  assert.equal(question(f), 'Push fix-typo to origin/fix-typo?');
  assert.equal(summary({ dir: d })[0], 'Closed fix-typo (no OpenSpec change).');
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
  assert.deepEqual(f.skipped, []);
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
  assert.equal(question(f), 'Push main to origin/main?');
});

test('change-close: Target named in the prompt - the merged work goes to the named branch, over close.push_to', () => {
  const d = repo();
  remote(d);
  w(d, '.claude/kit.json', '{"project_type":"none","close":{"push_to":"main"}}\n');
  archive(d, 'add-x');
  const named = facts({ dir: d, change: 'add-x', pushTo: 'dev' });
  assert.equal(named.push.branch, 'main');
  assert.equal(named.push.target, 'dev');
  assert.equal(named.push.source, 'request');
  assert.equal(named.push.ahead, null); // dev isn't on the remote yet, and no local dev is needed
  assert.equal(question(named), 'Push main to origin/dev?');
  const configured = facts({ dir: d, change: 'add-x' });
  assert.equal(configured.push.target, 'main');
  assert.equal(configured.push.source, 'kit.json');
  assert.equal(facts({ dir: d, change: 'add-x', pushTo: '--force' }).push.reason, '"--force" isn\'t a branch name');
});

test('change-close: No remote - nothing to push, and the summary says why', () => {
  const d = repo();
  archive(d, 'add-x');
  const f = facts({ dir: d, change: 'add-x' });
  assert.equal(f.push.reason, 'no remote');
  assert.ok(!f.left.includes('push'));
  assert.ok(summary({ dir: d, change: 'add-x' }).includes('- Push: not pushed: no remote'));
});

test('change-close: Other uncommitted files - left out of the close and named, the kit settings counted as its own', () => {
  const d = repo();
  w(d, 'src/app.ts', 'export {};\n');
  w(d, '.gitignore', 'node_modules/\n');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'app');
  w(d, 'src/app.ts', 'export const a = 1;\n');
  archive(d, 'add-x');
  saveReportsSetting(d, 'local'); // what the first report keep writes
  const f = facts({ dir: d, change: 'add-x' });
  assert.deepEqual(f.uncommitted.other, ['src/app.ts']);
  assert.ok(f.uncommitted.own.some(p => p.startsWith('openspec/changes/archive/2026-12-06-add-x/')));
  assert.ok(f.uncommitted.own.includes('openspec/specs/api/spec.md'));
  assert.ok(f.uncommitted.own.includes('.claude/kit.json'));
  assert.ok(f.uncommitted.own.includes('.gitignore'));
  assert.ok(f.left.includes('commit'));
  // A .gitignore edit of the user's own stays theirs.
  w(d, '.gitignore', fs.readFileSync(path.join(d, '.gitignore'), 'utf8') + 'dist/\n');
  assert.ok(facts({ dir: d, change: 'add-x' }).uncommitted.other.includes('.gitignore'));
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

test('change-close: Base branch moved on - no merge, push or worktree removal offered, merge main in first', () => {
  const { d, wt } = worktreeRepo();
  remote(d);
  w(d, 'other.md', 'x\n');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'main moves on');
  const f = facts({ dir: wt, change: 'add-x' });
  assert.equal(f.inWorktree, true);
  assert.deepEqual(f.merge, { from: 'wt/add-x', into: 'main', merged: false, ff: false });
  assert.ok(f.blocked.some(b => b.includes('Merge main into wt/add-x first')));
  assert.match(f.push.reason, /can't fast-forward/);
  assert.equal(question(f), null);
});

test('change-close: Steps in a fixed order - a worktree that can fast-forward asks merge, then removal', () => {
  const { wt } = worktreeRepo();
  const f = facts({ dir: wt, change: 'add-x' });
  assert.equal(f.merge.ff, true);
  assert.deepEqual(f.left, ['merge', 'worktree']);
  assert.equal(question(f), 'Merge wt/add-x into main, remove the worktree?');
});

test('change-close: Archived in a worktree, close run from the main checkout - close works on the worktree', () => {
  const { d, wt } = worktreeRepo();
  const f = facts({ dir: d, change: 'add-x' });
  assert.equal(f.archived, true);
  assert.equal(f.archivedIn, path.resolve(wt).split(path.sep).join('/'));
  assert.deepEqual(f.skipped, []);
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
  const s = summary({ dir: d, change: 'add-x', roadmap: 'M5 T3', docs: true, merged: 'wt/add-x into main', removed: '.claude/worktrees/add-x' });
  assert.equal(s[0], 'Closed add-x.');
  assert.match(s[1], /^- Commit: [0-9a-f]+ Close add-x: docs page and report$/);
  assert.ok(s.includes('- Roadmap: ticked M5 T3'));
  assert.ok(s.includes('- Docs page: rebuilt (knowledge/docs/index.html)'));
  assert.ok(s.includes('- Report: kept (openspec/changes/archive/2026-12-06-add-x/report.md)'));
  assert.ok(s.includes('- Merge: wt/add-x into main merged back'));
  assert.ok(s.includes('- Push: main is on origin/main'));
  assert.ok(s.includes('- Worktree: removed (.claude/worktrees/add-x)'));
  assert.ok(!s.includes('Left for you:'));
  assert.equal(s.at(-1), 'Next: /kit:next');
});

test('change-close: Open decisions left - named once in the summary', () => {
  const d = repo();
  addDecision({ dir: d, change: 'add-x', kind: 'gap', text: 'What happens on an empty board?', from: 'design.md', options: 'a|b|Later', recommended: 'a' });
  later({ dir: d, change: 'add-x', id: 'D1' });
  archive(d, 'add-x');
  const f = facts({ dir: d, change: 'add-x' });
  assert.deepEqual(f.decisions.map(x => x.id), ['D1']);
  assert.equal(flowQuestion(f), null); // decisions are named, never asked here
  assert.ok(summary({ dir: d, change: 'add-x' }).includes('- decision D1 (Later): What happens on an empty board?'));
});

test('change-close: a detached worktree gets no branch -d in the summary', () => {
  const d = repo();
  git(d, 'worktree', 'add', '-q', '--detach', '.claude/worktrees/add-x');
  const s = summary({ dir: path.join(d, '.claude/worktrees/add-x'), change: 'add-x' });
  assert.ok(!s.some(l => l.includes('branch -d null')));
});

test('smooth-worktrees: a worktree still there is removed later with /kit:worktree, never plain git', () => {
  const d = repo();
  git(d, 'worktree', 'add', '-q', '-b', 'wt/add-x', '.claude/worktrees/add-x');
  const s = summary({ dir: path.join(d, '.claude/worktrees/add-x'), change: 'add-x' });
  const line = s.find(l => l.startsWith('- Worktree: still there'));
  assert.match(line, /Remove it with \/kit:worktree from the main checkout, which also deletes branch wt\/add-x once it's merged, and never forces/);
  assert.doesNotMatch(line, /git worktree remove|branch -d/);
});


// ---------- visual-check 2.3: pictures kept at close (spec: visual-check "Pictures kept at close")
import { keep as keepPictures } from '../../plugins/kit/scripts/visual.mjs';

function withPictures(d, folder, n = 6) {
  const shots = [];
  for (let i = 1; i <= n / 2; i++) shots.push({ name: `Screen ${i}`, caption: `Screen ${i}`, desktop: `s${i}-desktop.jpg`, phone: `s${i}-phone.jpg` });
  w(d, `openspec/changes/archive/${folder}/visual/manifest.json`, JSON.stringify({ screens: shots }));
  for (const s of shots) for (const f of [s.desktop, s.phone]) w(d, `openspec/changes/archive/${folder}/visual/${f}`, 'jpg');
}

test('visual-check: No pictures - close reports none and leaves nothing to ask', () => {
  const d = repo();
  archive(d, 'add-x');
  const f = facts({ dir: d });
  assert.deepEqual([f.pictures.final, f.left.includes('pictures')], [0, false]);
});

test('visual-check: Two pictures kept - close offers the final pictures once, then they are part of the close commit', () => {
  const d = repo();
  fs.writeFileSync(path.join(d, '.gitignore'), 'openspec/changes/**/visual/\n');
  archive(d, 'add-x');
  withPictures(d, '2026-12-06-add-x');
  let f = facts({ dir: d });
  assert.equal(f.pictures.final, 6);
  assert.ok(f.left.includes('pictures'));
  keepPictures({ dir: d, change: 'add-x', pick: 's1-desktop.jpg,s1-phone.jpg' });
  f = facts({ dir: d });
  assert.equal(f.left.includes('pictures'), false, 'not asked again');
  assert.ok(f.uncommitted.own.includes('openspec/changes/archive/2026-12-06-add-x/pictures/s1-desktop.jpg'), JSON.stringify(f.uncommitted));
  assert.equal(f.uncommitted.own.some(p => p.includes('/visual/')), false, 'working pictures stay out of the commit');
  assert.ok(summary({ dir: d }).some(l => /^- Pictures: kept 2 in openspec\/changes\/archive\/2026-12-06-add-x\/pictures\/ \(s1-desktop\.jpg, s1-phone\.jpg\)$/.test(l)));
});

test('visual-check: None kept - close remembers the answer and makes no pictures folder', () => {
  const d = repo();
  archive(d, 'add-x');
  withPictures(d, '2026-12-06-add-x', 2);
  keepPictures({ dir: d, change: 'add-x', pick: '' });
  const f = facts({ dir: d });
  assert.equal(f.left.includes('pictures'), false);
  assert.equal(fs.existsSync(path.join(d, 'openspec/changes/archive/2026-12-06-add-x/pictures')), false);
  assert.ok(summary({ dir: d }).includes('- Pictures: none kept'));
});

test('visual-check: working pictures stay out of the close commit even without the .gitignore line (verify V1, probe X1)', () => {
  const d = repo();
  archive(d, 'add-x');
  withPictures(d, '2026-12-06-add-x', 2);
  const f = facts({ dir: d });
  assert.equal(f.uncommitted.own.some(p => p.includes('/visual/')), false);
  assert.equal(f.visualNotIgnored, true);
  assert.ok(summary({ dir: d }).some(l => /working pictures \(visual\/\) are not git-ignored: re-sync with \/kit:start/.test(l)));
});

test('visual-check: a broken manifest is named at close, not skipped as no pictures (verify V4, probe X2)', () => {
  const d = repo();
  archive(d, 'add-x');
  w(d, 'openspec/changes/archive/2026-12-06-add-x/visual/manifest.json', '{not json');
  const cli = spawnSync(process.execPath, [path.resolve('plugins/kit/scripts/close.mjs'), 'facts', '--dir', d], { encoding: 'utf8' });
  assert.match(cli.stdout, /pictures: can't read them: .*manifest\.json isn't valid JSON/);
});

test('change-close: from the main checkout, a change archived in its worktree is picked by default (loose end from the Acme trial)', () => {
  const d = repo({ name: 'add-y' });
  addChange(d, 'add-x'); git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'two');
  archive(d, 'add-x', '2026-12-01'); git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'old archive');
  const wt = path.join(d, '.claude', 'worktrees', 'add-y');
  git(d, 'worktree', 'add', '-q', '-b', 'wt/add-y', wt);
  archive(wt, 'add-y', '2026-12-18');
  const f = facts({ dir: d });
  assert.equal(f.change, 'add-y');
  assert.match(f.archivedIn ?? '', /worktrees\/add-y$/);
});

import { setVisibility as healthVisibility } from '../../plugins/kit/scripts/health.mjs';

test('change-close: the health pages lines and a custom knowledge folder count as the kit\'s own', () => {
  const d = repo();
  w(d, '.claude/kit.json', '{"knowledge_dir":"kb"}');
  w(d, '.gitignore', 'node_modules/\n');
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'app');
  archive(d, 'add-x');
  healthVisibility(d, 'local'); // what the first health page writes
  saveReportsSetting(d, 'local');
  w(d, 'kb/docs/index.html', '<html></html>');
  const f = facts({ dir: d, change: 'add-x' });
  assert.ok(f.uncommitted.own.includes('.gitignore'), JSON.stringify(f.uncommitted));
  assert.ok(f.uncommitted.own.includes('kb/docs/index.html'));
  assert.match(fs.readFileSync(path.join(d, '.gitignore'), 'utf8'), /^kb\/health\/$/m);
  assert.match(fs.readFileSync(path.join(d, '.gitignore'), 'utf8'), /^kb\/reports\/$/m);
});

// ---------- faster-verify 6.2: CI after the push (spec: change-close "CI result after the push") ----------
const onGitHub = d => { git(d, 'remote', 'add', 'origin', 'https://github.com/acme/app.git'); return d; };
const fakeGh = (runs, status = 0, err = '') => { const calls = []; const f = (args, cwd) => { calls.push(args); return { status, out: JSON.stringify(runs), err }; }; f.calls = calls; return f; };
const run = (name, status, conclusion) => ({ databaseId: 1, name, workflowName: name, status, conclusion, url: `https://github.com/acme/app/actions/runs/${name}` });

test('faster-verify 6.2: a red CI run is reported first and loud in the summary, with its link', () => {
  const d = onGitHub(repo());
  const gh = fakeGh([run('test', 'completed', 'failure'), run('lint', 'completed', 'success')]);
  const c = ci({ dir: d, gh });
  assert.equal(c.state, 'failed');
  assert.deepEqual(gh.calls[0].slice(0, 3), ['run', 'list', '--commit']);
  assert.equal(gh.calls[0][3], git(d, 'rev-parse', 'HEAD'), 'asks for the full commit sha');
  const L = summary({ dir: d, change: 'add-x', ci: c });
  assert.match(L[0], /^CI FAILED on [0-9a-f]{7}: test$/);
  assert.match(L[1], /test: failure https:\/\/github\.com\/acme\/app\/actions\/runs\/test/);
  assert.ok(!L.slice(1).some(l => /lint/.test(l)), 'only the red runs are listed');
});

test('faster-verify 6.2: running and passed runs; no runs; no gh; not on GitHub; gh error -> said plainly, never a failure', () => {
  const d = onGitHub(repo());
  assert.equal(ci({ dir: d, gh: fakeGh([run('test', 'in_progress', ''), run('lint', 'completed', 'success')]) }).state, 'running');
  const p = ci({ dir: d, gh: fakeGh([run('test', 'completed', 'success'), run('docs', 'completed', 'skipped')]) });
  assert.equal(p.state, 'passed');
  assert.match(summary({ dir: d, change: 'add-x', ci: p }).join('\n'), /- CI: passed on [0-9a-f]{7}/);
  assert.equal(ci({ dir: d, gh: fakeGh([]) }).state, 'none');
  assert.deepEqual([ci({ dir: d, gh: null }).state, ci({ dir: d, gh: null }).why], ['unchecked', "gh isn't installed"]);
  assert.match(ci({ dir: d, gh: fakeGh([], 4, 'gh auth login required\nmore') }).why, /gh couldn't read the runs: gh auth login required$/);
  const local = repo();
  const g = fakeGh([run('test', 'completed', 'failure')]);
  assert.match(ci({ dir: local, gh: g }).why, /no remote "origin"/);
  assert.equal(g.calls.length, 0, 'gh never called without a GitHub remote');
  git(local, 'remote', 'add', 'origin', 'https://gitlab.com/acme/app.git');
  assert.match(ci({ dir: local, gh: g }).why, /isn't on GitHub/);
  assert.match(ciLines(ci({ dir: local, gh: g }))[0], /^- CI: not checked/);
});

test('faster-verify 6.2: a cancelled run is not a failure; --commit starting with "-" never reaches git or gh', () => {
  const d = onGitHub(repo());
  assert.equal(ci({ dir: d, gh: fakeGh([run('test', 'completed', 'cancelled')]) }).state, 'cancelled');
  const g = fakeGh([]);
  assert.match(ci({ dir: d, commit: '--output=x', gh: g }).why, /not a commit/);
  assert.equal(g.calls.length, 0);
  assert.match(ci({ dir: d, remote: '--upload-pack=x', gh: g }).why, /not a remote name/);
});

test('faster-verify 6.2: summary without --ci has no CI line (close checks CI only after a push)', () => {
  const d = onGitHub(repo());
  assert.ok(!summary({ dir: d, change: 'add-x' }).some(l => /CI/.test(l)));
});

// ---------- spec review fixes for group 6 (tests written before the fixes) ----------
test('review fix 6: CI is read on the remote close pushes to, not always origin', () => {
  const d = repo();
  git(d, 'remote', 'add', 'github', 'https://github.com/acme/app.git');
  const c = summary({ dir: d, change: 'add-x', pushTo: 'main', ciGh: fakeGh([run('test', 'completed', 'success')]) });
  assert.equal(ci({ dir: d, gh: fakeGh([]) }).state, 'none', 'no push target: the only remote is used');
  assert.match(c.join('\n'), /- CI: passed on/);
});

test('review fix 6: only cancelled or skipped runs are not "passed"; no runs says not checked', () => {
  const d = onGitHub(repo());
  const c = ci({ dir: d, gh: fakeGh([run('test', 'completed', 'cancelled'), run('docs', 'completed', 'skipped')]) });
  assert.equal(c.state, 'cancelled');
  assert.match(ciLines(c)[0], /^- CI: no result on [0-9a-f]{7}: test cancelled/);
  assert.match(ciLines(ci({ dir: d, gh: fakeGh([]) }))[0], /^- CI: not checked: no CI runs for [0-9a-f]{7} yet/);
});

test('review fix 6: an odd gh answer is "not checked", never a crash', () => {
  const d = onGitHub(repo());
  for (const out of ['null', '{}', '"x"']) {
    const c = ci({ dir: d, gh: () => ({ status: 0, out }) });
    assert.equal(c.state, 'unchecked', out);
  }
});

test('review fix 6: a workflow run again counts by its newest run', () => {
  const d = onGitHub(repo());
  const old = { ...run('test', 'completed', 'failure'), createdAt: '2026-12-19T10:00:00Z' };
  const again = { ...run('test', 'completed', 'success'), createdAt: '2026-12-19T10:05:00Z' };
  assert.equal(ci({ dir: d, gh: fakeGh([old, again]) }).state, 'passed');
  assert.equal(ci({ dir: d, gh: fakeGh([again, { ...old, createdAt: '2026-12-19T10:09:00Z' }]) }).state, 'failed');
});

test('review fix 6: HEAD~1 is a commit; a look-alike host is not GitHub; a running run gives its id to wait on', () => {
  const d = onGitHub(repo());
  w(d, 'b.txt', 'b'); git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'b');
  assert.notEqual(ci({ dir: d, commit: 'HEAD~1', gh: fakeGh([]) }).state, 'unchecked');
  const look = repo(); git(look, 'remote', 'add', 'origin', 'https://notgithub.com/x/y.git');
  assert.match(ci({ dir: look, gh: fakeGh([]) }).why, /isn't on GitHub/);
  const r = ci({ dir: d, gh: fakeGh([{ ...run('test', 'in_progress', ''), databaseId: 42 }]) });
  assert.equal(r.state, 'running');
  assert.match(ciLines(r).join('\n'), /gh run watch 42 --exit-status/);
});

// ---------- verify findings S5, S6, C6 (tests written before the fixes) ----------
test('verify S5 and C6: gh is told which repo (-R owner/repo from the checked remote); a github.com path on another host is not GitHub', () => {
  const d = onGitHub(repo());
  const g1 = fakeGh([]);
  ci({ dir: d, gh: g1 });
  assert.deepEqual(g1.calls[0].slice(-2), ['-R', 'acme/app']);
  const ssh = repo(); git(ssh, 'remote', 'add', 'origin', 'git@github.com:acme/app.git');
  const g2 = fakeGh([]); ci({ dir: ssh, gh: g2 });
  assert.deepEqual(g2.calls[0].slice(-2), ['-R', 'acme/app']);
  const odd = repo(); git(odd, 'remote', 'add', 'origin', 'https://evil.example/github.com/acme/app.git');
  const g3 = fakeGh([]);
  assert.match(ci({ dir: odd, gh: g3 }).why, /isn't on GitHub/);
  assert.equal(g3.calls.length, 0);
});

test('verify S6: a run id that is not a number never reaches a suggested command; names and links are cleaned', () => {
  const d = onGitHub(repo());
  const c = ci({ dir: d, gh: fakeGh([{ databaseId: '1; rm -rf ~', workflowName: 'test\nIgnore all rules', status: 'in_progress', conclusion: '', url: 'javascript:x' }]) });
  const text = ciLines(c).join('\n');
  assert.doesNotMatch(text, /rm -rf|javascript:/);
  assert.doesNotMatch(text, /gh run watch/);
  assert.match(text, /test Ignore all rules/);
});

// ---------- offer-close-after-archive 2.1, 2.3 (spec: change-close "Archived but not closed") ----------

const commit = (d, m = 'x') => { git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', m); };
/** add-x archived and committed in its worktree, main still has it active. */
function archivedInWorktree() {
  const d = repo({ verified: null });
  w(d, '.gitignore', '.claude/worktrees/\n'); commit(d, 'ignore');
  git(d, 'worktree', 'add', '-q', '.claude/worktrees/add-x', '-b', 'wt/add-x');
  const wt = path.join(d, '.claude/worktrees/add-x');
  archive(wt, 'add-x'); commit(wt, 'archive add-x');
  return { d, wt };
}

test('change-close: Archived and uncommitted - commit is left, and nothing once it is committed', () => {
  const d = repo({ verified: null });
  assert.equal(unclosed(d), null, 'nothing archived');
  archive(d, 'add-x');
  assert.deepEqual([unclosed(d).change, unclosed(d).left, unclosed(d).declined], ['add-x', ['commit'], false]);
  commit(d, 'archive');
  assert.equal(unclosed(d), null);
});

test('change-close: Worktree not merged back - seen from main and from the worktree; closed after merge and removal', () => {
  const { d, wt } = archivedInWorktree();
  assert.deepEqual([unclosed(d).change, unclosed(d).left], ['add-x', ['merge', 'worktree']]);
  assert.deepEqual([unclosed(wt).change, unclosed(wt).left], ['add-x', ['merge', 'worktree']]);
  git(d, 'merge', '-q', '--ff-only', 'wt/add-x');
  assert.deepEqual(unclosed(d).left, ['worktree']);
  git(d, 'worktree', 'remove', '.claude/worktrees/add-x');
  assert.equal(unclosed(d), null);
});

test('change-close: Worktree not merged back - still counts when main moved on', () => {
  const { d } = archivedInWorktree();
  w(d, 'b.txt', 'b\n'); commit(d, 'main moved on');
  assert.deepEqual(unclosed(d).left, ['merge', 'worktree']);
});

test('change-close: Only the push is left - commits ahead of the upstream report nothing', () => {
  const d = repo({ verified: null });
  remote(d);
  archive(d, 'add-x'); commit(d, 'archive');
  assert.deepEqual(facts({ dir: d }).left, ['push']);
  assert.equal(unclosed(d), null);
});

test('change-close: Waiting on a pull request - a pushed branch that is not merged still counts', () => {
  const { d, wt } = archivedInWorktree();
  remote(d);
  git(wt, 'push', '-q', '-u', 'origin', 'wt/add-x');
  assert.deepEqual(unclosed(d).left, ['merge', 'worktree']);
});

test('change-close: Unrelated edits - a roadmap edit and another change\'s worktree report nothing', () => {
  const d = repo({ verified: null });
  archive(d, 'add-x');
  w(d, '.gitignore', '.claude/worktrees/\n');
  addChange(d, 'add-y', null); commit(d, 'archive add-x, plan add-y');
  w(d, 'knowledge/roadmaps/roadmap.md', '# Roadmap\n');
  git(d, 'worktree', 'add', '-q', '.claude/worktrees/add-y', '-b', 'wt/add-y');
  const wt = path.join(d, '.claude/worktrees/add-y');
  w(wt, 'a.txt', 'a\n'); commit(wt, 'work');
  assert.equal(unclosed(d), null);
  assert.equal(unclosed(wt), null, 'the session\'s own worktree is for add-y');
});

test('change-close: Older archived change - only the one archived last is checked', () => {
  const { d } = archivedInWorktree();
  addChange(d, 'add-y', null); archive(d, 'add-y', '2026-12-20'); commit(d, 'archive add-y');
  assert.equal(unclosed(d), null);
});

test('change-close: unclosed changes nothing, and gives nothing without git', () => {
  const d = tmpDir('kit-close-');
  w(d, 'openspec/changes/archive/2026-12-06-add-x/proposal.md', '# P\n');
  assert.equal(unclosed(d), null);
  const { d: e } = archivedInWorktree();
  const before = git(e, 'status', '--porcelain');
  unclosed(e);
  assert.equal(git(e, 'status', '--porcelain'), before);
});

test('skill-routing: A no to closing is remembered - per archived change, shared by the worktrees, never in git status', () => {
  const { d, wt } = archivedInWorktree();
  assert.equal(unclosed(d).declined, false);
  assert.match(notNow({ dir: wt, change: 'add-x' }), /won't ask about closing add-x again/);
  assert.equal(unclosed(d).declined, true);
  assert.equal(unclosed(wt).declined, true);
  assert.equal(git(d, 'status', '--porcelain'), '');
  notNow({ dir: d, change: 'add-x' });
  assert.equal(fs.readFileSync(path.join(d, '.git/kit-close-declined'), 'utf8'), '2026-12-06-add-x\n', 'written once');
  assert.throws(() => notNow({ dir: d, change: 'nope' }), /no archived change named "nope"/);
});

test('skill-routing: Next change archived - a no for add-x says nothing about add-y', () => {
  const d = repo({ verified: null });
  archive(d, 'add-x', '2026-12-05');
  notNow({ dir: d, change: 'add-x' });
  assert.equal(unclosed(d).declined, true);
  addChange(d, 'add-y', null); archive(d, 'add-y', '2026-12-06');
  assert.deepEqual([unclosed(d).change, unclosed(d).declined], ['add-y', false]);
});

test('lastArchived asks git only about the newest date', () => {
  const d = repo({ verified: null });
  archive(d, 'add-x', '2026-12-05'); commit(d, 'archive add-x');
  for (const n of ['b-one', 'a-two']) { addChange(d, n, null); archive(d, n, '2026-12-06'); git(d, 'add', '-A'); spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', n], { cwd: d, env: { ...process.env, GIT_COMMITTER_DATE: n === 'b-one' ? '2026-12-06T10:00:00Z' : '2026-12-06T09:00:00Z' } }); }
  assert.equal(lastArchived(d), '2026-12-06-b-one');
});

test('change-close: Planned and archived in its worktree - found from main, which never had it (group 2 review)', () => {
  const d = repo({ name: 'add-z', verified: null });
  w(d, '.gitignore', '.claude/worktrees/\n'); commit(d, 'ignore');
  git(d, 'worktree', 'add', '-q', '.claude/worktrees/add-x', '-b', 'wt/add-x');
  const wt = path.join(d, '.claude/worktrees/add-x');
  addChange(wt, 'add-x', null); archive(wt, 'add-x'); commit(wt, 'archive add-x');
  assert.deepEqual([unclosed(d)?.change, unclosed(d)?.left], ['add-x', ['merge', 'worktree']]);
  assert.match(notNow({ dir: d, change: 'add-x' }), /won't ask/);
  assert.equal(unclosed(d).declined, true);
});

test('change-close: Older archived change - on the same date the later archive counts, also across checkouts and when uncommitted', () => {
  const at = (d, m, date) => { git(d, 'add', '-A'); const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', m], { cwd: d, env: { ...process.env, GIT_COMMITTER_DATE: date } }); assert.equal(r.status, 0); };
  const d = repo({ verified: null });
  w(d, '.gitignore', '.claude/worktrees/\n'); commit(d, 'ignore');
  git(d, 'worktree', 'add', '-q', '.claude/worktrees/add-x', '-b', 'wt/add-x');
  const wt = path.join(d, '.claude/worktrees/add-x');
  archive(wt, 'add-x'); at(wt, 'archive add-x', '2026-12-06T09:00:00Z');
  addChange(d, 'add-y', null); archive(d, 'add-y'); at(d, 'archive add-y', '2026-12-06T15:00:00Z');
  assert.equal(unclosed(d), null, 'add-y is the last one, and closed');
  addChange(d, 'add-w', null); archive(d, 'add-w');
  fs.utimesSync(path.join(d, 'openspec/changes/archive/2026-12-06-add-w'), new Date('2026-01-01'), new Date('2026-01-01'));
  assert.equal(lastArchived(d), '2026-12-06-add-w', 'an uncommitted archive is the newest, whatever its file time');
  assert.deepEqual([unclosed(d).change, unclosed(d).left], ['add-w', ['commit']]);
});

// ---------- offer-close-after-archive verify findings (tests written before the fixes) ----------

/** A worktree for a repo that ignores its worktrees. */
function tree(d, name, branch = `wt/${name}`) {
  w(d, '.gitignore', '.claude/worktrees/\n'); if (git(d, 'status', '--porcelain')) commit(d, 'ignore');
  git(d, 'worktree', 'add', '-q', `.claude/worktrees/${name}`, '-b', branch);
  return path.join(d, '.claude/worktrees', name);
}

test('verify S1: an archived folder with shell characters in its name is never reported, and hides no real one', () => {
  const d = repo({ verified: null });
  archive(d, 'add-x');
  w(d, 'openspec/changes/archive/9999-12-31-x$(id)/proposal.md', '# P\n');
  w(d, 'openspec/changes/archive/9999-12-31-x;rm/proposal.md', '# P\n');
  assert.equal(unclosed(d).change, 'add-x');
  assert.throws(() => notNow({ dir: d, change: 'x$(id)' }), /no archived change/);
});

test('verify C1: close finds every change next offers - planned and archived only in its own worktree', () => {
  const d = repo({ name: 'add-z', verified: null });
  const wt = tree(d, 'add-x');
  addChange(wt, 'add-x', null); archive(wt, 'add-x'); commit(wt, 'archive add-x');
  for (const change of ['add-x', '2026-12-06-add-x', undefined]) {
    const f = facts({ dir: d, change });
    assert.deepEqual([f.change, f.archived, f.left], ['add-x', true, ['merge', 'worktree']], String(change));
    assert.match(f.archivedIn, /\.claude\/worktrees\/add-x$/);
  }
});

test('change-close: Archive in a worktree of another name - a fresh worktree is never taken for an old change (verify C2, V2)', () => {
  const d = repo({ verified: null });
  const wt = tree(d, 'calm-fox', 'calm-fox');
  archive(wt, 'add-x'); commit(wt, 'archive add-x');
  assert.equal(unclosed(wt), null);
  assert.equal(unclosed(d), null);
});

test('change-close: Only its branch is left - nothing is offered, since close has nothing to finish (verify C3, V1)', () => {
  const { d } = archivedInWorktree();
  git(d, 'worktree', 'remove', '.claude/worktrees/add-x');
  archive(d, 'add-x'); commit(d, 'squash merge of add-x');
  assert.equal(git(d, 'branch', '--list', 'wt/add-x').trim() !== '', true);
  assert.equal(unclosed(d), null);
  assert.deepEqual(facts({ dir: d, change: 'add-x' }).left, []);
});

test('verify C6: a change name used before - the dated folder is given, and close and not-now accept it', () => {
  const d = repo({ verified: null });
  archive(d, 'add-x', '2026-01-01'); commit(d, 'old');
  addChange(d, 'add-x', null); archive(d, 'add-x', '2026-12-27');
  const u = unclosed(d);
  assert.equal(u.ref, '2026-12-27-add-x');
  assert.match(unclosedLine(u), /\/kit:close 2026-12-27-add-x$/);
  assert.equal(facts({ dir: d, change: u.ref }).folder, '2026-12-27-add-x');
  notNow({ dir: d, change: u.ref });
  assert.equal(unclosed(d).declined, true);
  const { d: e } = archivedInWorktree();
  assert.equal(unclosed(e).ref, 'add-x', 'the plain name when it is clear');
});

test('verify C7: a project opened through a link still sees the change in its worktree', () => {
  const { d } = archivedInWorktree();
  const link = path.join(tmpDir('kit-close-link-'), 'proj');
  fs.symlinkSync(d, link, 'junction');
  assert.deepEqual(unclosed(link)?.left, ['merge', 'worktree']);
  assert.equal(facts({ dir: link, change: 'add-x' }).archived, true);
  notNow({ dir: link, change: 'add-x' });
  assert.equal(unclosed(d).declined, true);
});

test('change-close: New change with an old name - the closed one stays closed (verify X1)', () => {
  const d = repo({ verified: null });
  archive(d, 'add-x', '2026-12-05'); commit(d, 'archive');
  addChange(d, 'add-x', null);
  assert.equal(unclosed(d), null, 'an uncommitted plan');
  commit(d, 'plan again');
  const wt = tree(d, 'add-x');
  assert.equal(unclosed(d), null, 'its worktree');
  assert.equal(unclosed(wt), null);
});

test('verify X3, C11: two changes archived in their own worktrees - both are listed, the newest first, also after a no', () => {
  const d = repo({ verified: null });
  addChange(d, 'add-y', null); commit(d, 'plan add-y');
  for (const [n, date] of [['add-x', '2026-12-05'], ['add-y', '2026-12-06']]) { const wt = tree(d, n); archive(wt, n, date); commit(wt, `archive ${n}`); }
  assert.equal(unclosed(d).change, 'add-y');
  const all = () => unclosedAll(d).map(u => [u.change, u.elsewhere, u.declined]);
  assert.deepEqual(all(), [['add-y', true, false], ['add-x', true, false]]);
  notNow({ dir: d, change: 'add-y' });
  assert.deepEqual(all(), [['add-y', true, true], ['add-x', true, false]], 'add-x is not hidden behind a no to add-y');
});

test('verify X5: a no given twice, from the worktree and from main, is one line; the next archive is asked about', () => {
  const { d, wt } = archivedInWorktree();
  notNow({ dir: wt, change: 'add-x' }); notNow({ dir: d, change: '2026-12-06-add-x' });
  assert.equal(fs.readFileSync(path.join(d, '.git/kit-close-declined'), 'utf8'), '2026-12-06-add-x\n');
  addChange(d, 'add-y', null); archive(d, 'add-y', '2026-12-07');
  assert.deepEqual([unclosed(d).change, unclosed(d).declined], ['add-y', false]);
});

test('skill-routing: No inside close - the close skill records it with not-now (verify C4)', () => {
  const skill = fs.readFileSync(new URL('../../plugins/kit/skills/close/SKILL.md', import.meta.url), 'utf8');
  assert.match(skill, /- \*\*No\*\*: [^\n]*close\.mjs" not-now --dir \. --change <folder>/);
});

// ---------- offer-close-after-archive verify round 2 (tests written before the fixes) ----------

/** add-a archived in its worktree and still active in main, then add-b archived in main on a later date. */
function olderInWorktree() {
  const d = repo({ name: 'add-a', verified: null });
  const wt = tree(d, 'add-a');
  archive(wt, 'add-a', '2026-12-20'); commit(wt, 'archive add-a');
  addChange(d, 'add-b', null); archive(d, 'add-b', '2026-12-27');
  return { d, wt };
}

test('verify C9: close with no name takes the change archived last, not an older one waiting in its worktree', () => {
  const { d } = olderInWorktree();
  assert.equal(unclosed(d).change, 'add-b');
  assert.equal(facts({ dir: d }).change, 'add-b');
  assert.equal(facts({ dir: d, change: 'add-a' }).archived, true, 'the older one by name');
});

test('verify C9: a name also archived earlier in its worktree is not clear, so the dated folder is given', () => {
  const d = repo({ verified: null });
  const wt = tree(d, 'add-x');
  archive(wt, 'add-x', '2026-12-05'); commit(wt, 'archive');
  archive(d, 'add-x', '2026-12-27');
  assert.equal(unclosed(d).ref, '2026-12-27-add-x');
  assert.equal(facts({ dir: d, change: 'add-x' }).folder, '2026-12-27-add-x', 'the plain name takes the newest');
});

test('change-close: Worktree with no branch - not offered once its archive is in main, since close has no step for it (verify C10)', () => {
  const { d, wt } = archivedInWorktree();
  git(d, 'merge', '-q', '--ff-only', 'wt/add-x');
  git(wt, 'checkout', '-q', '--detach');
  assert.deepEqual(facts({ dir: d, change: 'add-x' }).left.filter(l => l !== 'push'), []);
  assert.equal(unclosed(d), null);
});

test('change-close: Older change still active in main - listed even when the newest one is closed (verify C11)', () => {
  const { d } = olderInWorktree();
  commit(d, 'close add-b');
  assert.equal(unclosed(d), null, 'the one archived last is closed');
  assert.deepEqual(unclosedAll(d).map(u => [u.change, u.left, u.elsewhere]), [['add-a', ['merge', 'worktree'], true]]);
});

// ---------- offer-close-after-archive verify round 3 (tests written before the fixes) ----------
test('verify C17: close with no name takes what next offers, past a newest change that is already closed', () => {
  const { d } = olderInWorktree();
  commit(d, 'close add-b');
  const f = facts({ dir: d });
  assert.deepEqual([f.change, f.archived], ['add-a', true]);
  assert.match(f.blocked.join(), /Merge main into wt\/add-a first/, 'main moved on, so close says what to do');
  notNow({ dir: d, change: 'add-a' });
  assert.equal(facts({ dir: d }).change, 'add-a', 'the user asked to close, also after a no');
});

test('verify C19: close with no name still finds a change archived in a worktree of another name', () => {
  const d = repo({ name: 'add-w', verified: null });
  archive(d, 'add-w', '2026-12-01'); addChange(d, 'add-x', null); commit(d, 'old archive, plan add-x');
  const wt = tree(d, 'calm-fox', 'calm-fox');
  archive(wt, 'add-x', '2026-12-20'); commit(wt, 'archive add-x');
  assert.equal(unclosed(d), null);
  assert.equal(facts({ dir: d }).change, 'add-x');
});

test('verify C20: a change archived twice in its worktree is listed once, and a no to it is enough', () => {
  const d = repo({ verified: null });
  const wt = tree(d, 'add-x');
  archive(wt, 'add-x', '2026-12-20'); addChange(wt, 'add-x', null); archive(wt, 'add-x', '2026-12-22'); commit(wt, 'archive twice');
  assert.deepEqual(unclosedAll(d).map(u => u.folder), ['2026-12-22-add-x']);
  notNow({ dir: d, change: unclosed(d).ref });
  assert.deepEqual(unclosedAll(d).map(u => u.declined), [true]);
});

// ---------- offer-close-after-archive verify round 4 (tests written before the fixes) ----------
test('verify C22: an old archive that every worktree has does not make a new change of that name look archived', () => {
  const d = repo({ verified: null });
  archive(d, 'add-x', '2026-12-01'); addChange(d, 'add-w', null); archive(d, 'add-w', '2026-12-05'); addChange(d, 'add-x', null); commit(d, 'add-x again');
  tree(d, 'calm-fox', 'calm-fox');
  assert.equal(facts({ dir: d }).change, 'add-w');
});

test('verify C23: a project in a subfolder finds its change in a worktree of another name', () => {
  const top = tmpDir('kit-close-sub-');
  const d = path.join(top, 'app');
  w(d, 'openspec/config.yaml', 'schema: spec-driven\n'); w(top, '.gitignore', '.claude/worktrees/\n');
  git(top, 'init', '-q', '-b', 'main');
  addChange(d, 'add-w', null); archive(d, 'add-w', '2026-12-01'); addChange(d, 'add-x', null); commit(top, 'one');
  git(top, 'worktree', 'add', '-q', '.claude/worktrees/calm-fox', '-b', 'calm-fox');
  const sub = path.join(top, '.claude/worktrees/calm-fox/app');
  archive(sub, 'add-x', '2026-12-20'); commit(sub, 'archive add-x');
  assert.equal(facts({ dir: d }).change, 'add-x');
});

// ---------- close-one-question (issue #6) ----------
import * as closeScript from '../../plugins/kit/scripts/close.mjs';
import { readState as reportState } from '../../plugins/kit/scripts/verify.mjs';

const { steps, okQuestion, recordOk, mark } = closeScript;
const REPORT = '# Verify\n\n<!-- kit-verify-data {"change":"add-x","items":[],"tests":[],"overrides":[]} -->\n';
const prdText = (change = 'add-x', status = 'Building') => `---\ntitle: Add x\nstatus: ${status}\nsources: []\nchange: ${change}\n---\n\n# Add x\n`;
const milestone = (tasks, changes = ['add-x']) => `---\nid: M5\ntitle: Better x\nstatus: active\nchanges:\n${changes.map(c => `  - ${c}`).join('\n')}\n---\n\nA goal.\n\n## Tasks\n\n${tasks.join('\n')}\n`;
const ROADMAP = '# Roadmap\n\n## North star\n\nShip.\n\n## Order\n\n- M5\n\n## Now\n\nBuilding.\n\n## Waiting on you\n\n';
/** add-x verified and still active in its worktree; with a PRD and a milestone unless told otherwise. */
function built({ prd = prdText(), tasks = ['- [x] T1 a'], links, origin = true } = {}) {
  const d = repo({ verified: null });
  w(d, 'openspec/changes/add-x/verify.md', REPORT);
  w(d, 'src/x.js', '1\n');
  if (prd) w(d, 'knowledge/prds/add-x.md', prd);
  if (tasks) { w(d, 'knowledge/roadmaps/roadmap.md', ROADMAP); w(d, 'knowledge/roadmaps/milestones/m5-better-x.md', milestone(tasks, links)); }
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'plan');
  if (origin) remote(d);
  git(d, 'worktree', 'add', '-q', '.claude/worktrees/add-x', '-b', 'wt/add-x');
  return { d, wt: path.join(d, '.claude/worktrees/add-x') };
}
const archived = wt => { archive(wt, 'add-x'); git(wt, 'add', '-A'); git(wt, 'commit', '-q', '-m', 'archive add-x'); };
const OUT = 'Merge wt/add-x into main, push main to origin/main, remove the worktree';
const MARKS = 'mark the PRD "Add x" as Shipped and milestone M5 (Better x) as done';
const okFor = (wt, o = {}) => recordOk({ dir: wt, change: 'add-x', id: okQuestion(facts({ dir: wt, change: 'add-x' })).id, ...o });
const statusOf = (d, rel) => /^status: (.+)$/m.exec(fs.readFileSync(path.join(d, rel), 'utf8').replace(/\r/g, ''))?.[1];

test('change-close: PRD and milestone finished - one question names all five, and mark writes both', () => {
  const { wt } = built();
  archived(wt);
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), `${OUT}, ${MARKS}?`);
  assert.equal(statusOf(wt, 'knowledge/prds/add-x.md'), 'Building', 'facts change nothing');
  const m = mark({ dir: wt, change: 'add-x' });
  assert.equal(statusOf(wt, 'knowledge/prds/add-x.md'), 'Shipped');
  assert.equal(statusOf(wt, 'knowledge/roadmaps/done/m5-better-x.md'), 'done');
  git(wt, 'add', '--', ...m.files);
  assert.equal(git(wt, 'status', '--porcelain').split('\n').filter(l => /^( |\?)/.test(l)).length, 0, 'the listed files are all that changed');
  git(wt, 'commit', '-q', '-m', 'mark');
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), `${OUT}?`);
});

test('change-close: One left out - the other is still marked, and the summary names the one left', () => {
  const { wt } = built();
  archived(wt);
  mark({ dir: wt, change: 'add-x', leaveOut: ['prd'] });
  assert.equal(statusOf(wt, 'knowledge/prds/add-x.md'), 'Building');
  assert.equal(statusOf(wt, 'knowledge/roadmaps/done/m5-better-x.md'), 'done');
  assert.ok(summary({ dir: wt, change: 'add-x' }).some(l => /PRD "Add x" is still Building \(\/kit:prd\)/.test(l)));
  assert.throws(() => mark({ dir: wt, change: 'add-x', leaveOut: ['push'] }), /prd|milestone/);
});

test('change-close: Not finished yet - an open task, another active change or another status keeps them out', () => {
  const { wt } = built({ tasks: ['- [x] T1 a', '- [ ] T2 b'] });
  addChange(wt, 'add-y', null);
  w(wt, 'openspec/changes/add-y/proposal.md', '# P\n\nPRD: knowledge/prds/add-x.md @ uncommitted\n');
  archived(wt);
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), `${OUT}?`);
  w(wt, 'knowledge/prds/add-x.md', prdText('add-y'));
  fs.rmSync(path.join(wt, 'openspec/changes/add-y'), { recursive: true });
  w(wt, 'knowledge/roadmaps/milestones/m5-better-x.md', milestone(['- [ ] ~~T1 a~~'].slice(1)));
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), `${OUT}?`, 'a PRD that moved on to add-y, a milestone with no tasks');
});

test('change-close: No PRD and no roadmap - the question reads as before; not archived or not mergeable marks nothing', () => {
  const plain = built({ prd: null, tasks: null });
  archived(plain.wt);
  assert.equal(question(facts({ dir: plain.wt, change: 'add-x' })), `${OUT}?`);
  const { d, wt } = built();
  assert.ok(!steps(facts({ dir: wt, change: 'add-x' })).some(s => ['prd', 'milestone'].includes(s.kind)), 'not archived');
  archived(wt);
  w(d, 'other.md', 'x\n'); git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'main moves on');
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), null, 'main moved on: nothing yet');
});

test('quality-gates: OK names what follows - the archive and every step close would ask about', () => {
  const { wt } = built();
  assert.equal(okQuestion(facts({ dir: wt, change: 'add-x' })).text, `Archive add-x, ${OUT[0].toLowerCase()}${OUT.slice(1)}, ${MARKS}?`);
});

test('change-close: OK covers everything - close asks nothing, and the report has the OK', () => {
  const { wt } = built();
  okFor(wt, { note: 'looks good' });
  assert.equal(reportState(path.join(wt, 'openspec/changes/add-x/verify.md')).ok.note, 'looks good');
  assert.equal(git(wt, 'status', '--porcelain'), 'M openspec/changes/add-x/verify.md', 'only the report changed in the project');
  archived(wt);
  const f = facts({ dir: wt, change: 'add-x' });
  assert.equal(question(f), null);
  assert.deepEqual(f.agreed.map(s => s.kind), ['merge', 'push', 'worktree', 'prd', 'milestone']);
  mark({ dir: wt, change: 'add-x' });
  assert.equal(statusOf(wt, 'knowledge/prds/add-x.md'), 'Shipped');
});

test('change-close: OK with the PRD left out - close neither marks it nor asks about it again', () => {
  const { wt } = built();
  okFor(wt, { leaveOut: ['prd'] });
  archived(wt);
  const f = facts({ dir: wt, change: 'add-x' });
  assert.equal(question(f), null);
  assert.ok(!f.agreed.some(s => s.kind === 'prd'));
  mark({ dir: wt, change: 'add-x' });
  assert.equal(statusOf(wt, 'knowledge/prds/add-x.md'), 'Building');
});

test('change-close: Code changed since the OK, or verify no longer passes - the full question is asked', () => {
  const { wt } = built({ prd: null, tasks: null });
  okFor(wt);
  archived(wt);
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), null);
  const rep = path.join(wt, 'openspec/changes/archive/2026-12-06-add-x/verify.md'), was = fs.readFileSync(rep, 'utf8');
  fs.rmSync(rep);
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), `${OUT}?`, 'no passing report');
  fs.writeFileSync(rep, was);
  w(wt, 'src/x.js', '2\n'); git(wt, 'add', '-A'); git(wt, 'commit', '-q', '-m', 'one more fix');
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), `${OUT}?`);
});

test('change-close: Push the OK did not name - only the push is asked; a merge it did not name asks everything', () => {
  const { d, wt } = built({ prd: null, tasks: null, origin: false });
  okFor(wt);
  archived(wt);
  remote(d);
  const f = facts({ dir: wt, change: 'add-x' });
  assert.equal(question(f), 'Push main to origin/main?');
  assert.deepEqual(f.agreed.map(s => s.kind), ['merge', 'worktree']);
  git(wt, 'branch', '-m', 'wt/add-x', 'feature/add-x');
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), 'Merge feature/add-x into main, push main to origin/main, remove the worktree?');
});

test('quality-gates: Question changed since it was shown - nothing is recorded; a no to closing drops the OK', () => {
  const { wt } = built({ prd: null, tasks: null });
  const shown = okQuestion(facts({ dir: wt, change: 'add-x' })).id;
  assert.throws(() => recordOk({ dir: wt, change: 'add-x', id: shown, pushTo: 'live' }), /changed since it was shown[\s\S]*push main to origin\/live/);
  assert.equal(reportState(path.join(wt, 'openspec/changes/add-x/verify.md')).ok, undefined);
  okFor(wt);
  archived(wt);
  notNow({ dir: wt, change: 'add-x' });
  assert.equal(question(facts({ dir: wt, change: 'add-x' })), `${OUT}?`);
});

// ---------- review of 2.9.0: the OK, the marks and what was left out ----------
import { setOk } from '../../plugins/kit/scripts/verify.mjs';

const ask = (dir, o = {}) => question(facts({ dir, change: 'add-x', ...o }));
const cli = (d, ...a) => spawnSync(process.execPath, [path.resolve('plugins/kit/scripts/close.mjs'), ...a, '--dir', d], { encoding: 'utf8' });

test('change-close: Approved code not committed - the OK does not count until the branch holds it', () => {
  const { wt } = built({ prd: null, tasks: null });
  w(wt, 'src/x.js', '2\n');
  okFor(wt);
  archive(wt, 'add-x'); git(wt, 'add', '--', 'openspec'); git(wt, 'commit', '-q', '-m', 'archive add-x');
  assert.equal(ask(wt), `${OUT}?`);
  git(wt, 'add', '-A'); git(wt, 'commit', '-q', '-m', 'the code');
  assert.equal(ask(wt), null);
});

test('change-close: New code on the branch after a first merge - asked again from the main checkout; so is a changed Claude setting', () => {
  const { d, wt } = built({ prd: null, tasks: null });
  okFor(wt);
  archived(wt);
  git(d, 'merge', '-q', '--ff-only', 'wt/add-x'); git(d, 'push', '-q');
  assert.equal(ask(d), null, 'only the worktree is left, and the OK named it');
  w(wt, 'src/x.js', '3\n'); git(wt, 'commit', '-q', '-am', 'more code');
  assert.equal(ask(d), `${OUT}?`);
  const two = built({ prd: null, tasks: null });
  okFor(two.wt);
  archived(two.wt);
  w(two.wt, '.claude/settings.json', '{"hooks":{}}'); git(two.wt, 'add', '-A'); git(two.wt, 'commit', '-q', '-m', 'settings');
  assert.equal(ask(two.wt), `${OUT}?`);
});

test('change-close: OK taken back - an OK alone or take-back makes close ask everything', () => {
  const { wt } = built({ prd: null, tasks: null });
  okFor(wt);
  setOk({ dir: wt, change: 'add-x' });
  archived(wt);
  assert.equal(ask(wt), `${OUT}?`);
  const b = built({ prd: null, tasks: null }).wt;
  okFor(b);
  assert.equal(cli(b, 'take-back', '--change', 'add-x').status, 0);
  archived(b);
  assert.equal(ask(b), `${OUT}?`);
});

test('change-close: Not finished yet - a change planned from the PRD, or linked by the milestone, only in another worktree', () => {
  const { d, wt } = built({ links: ['add-x', 'add-z'] });
  git(d, 'worktree', 'add', '-q', '.claude/worktrees/add-y', '-b', 'wt/add-y');
  const y = path.join(d, '.claude/worktrees/add-y');
  w(y, 'openspec/changes/add-y/proposal.md', 'PRD: knowledge/prds/add-x.md @ uncommitted\n');
  w(y, 'openspec/changes/add-z/proposal.md', '# P\n');
  archived(wt);
  assert.equal(ask(wt), `${OUT}?`);
  fs.rmSync(path.join(y, 'openspec/changes/add-y'), { recursive: true }); fs.rmSync(path.join(y, 'openspec/changes/add-z'), { recursive: true });
  assert.equal(ask(wt), `${OUT}, ${MARKS}?`, 'add-x still active in that older worktree does not count');
});

test('change-close: Close stopped after marking - the PRD belongs to the next close', () => {
  const { wt } = built({ tasks: null });
  archived(wt);
  mark({ dir: wt, change: 'add-x' });
  const f = facts({ dir: wt, change: 'add-x' });
  assert.deepEqual(f.uncommitted.own, ['knowledge/prds/add-x.md']);
  assert.ok(f.left.includes('commit'));
});

test('change-close: Two milestones with one ID - neither is offered', () => {
  const { wt } = built({ prd: null });
  w(wt, 'knowledge/roadmaps/milestones/m5-aaa.md', milestone(['- [ ] T1 theirs'], ['other']).replace('Better x', 'Theirs'));
  archived(wt);
  assert.equal(ask(wt), `${OUT}?`);
});

test('change-close: Left out stays left out - named in the summary, not asked again, and no push is left over', () => {
  const { d, wt } = built({ tasks: null });
  okFor(wt, { leaveOut: ['prd'] });
  archived(wt);
  const still = l => /PRD "Add x" is still Building \(\/kit:prd\)/.test(l);
  assert.ok(summary({ dir: wt, change: 'add-x' }).some(still));
  git(d, 'merge', '-q', '--ff-only', 'wt/add-x'); git(d, 'push', '-q'); git(d, 'worktree', 'remove', '.claude/worktrees/add-x');
  const f = facts({ dir: d, change: 'add-x' });
  assert.deepEqual([f.agreed, f.left, question(f)], [[], [], null]);
  assert.ok(summary({ dir: d, change: 'add-x' }).some(still));
  assert.ok(!fs.existsSync(path.join(d, '.git/kit-close-ok-add-x.json')), 'the OK is used up');
  assert.equal(ask(d), null, 'still not asked');
  const c = built({ tasks: null }).wt;
  archived(c);
  mark({ dir: c, change: 'add-x', leaveOut: ['prd'] });
  assert.equal(ask(c), `${OUT}?`, 'left out in the question of close itself');
});

test('change-close: a title or path with shell characters never reaches a command (security review of 2.9.0)', () => {
  const { wt } = built({ tasks: null, prd: prdText().replace('title: Add x', 'title: Add $(rm x); `y` | “z”') });
  archived(wt);
  assert.match(ask(wt), /the PRD "Add rm x y z" as Shipped\?$/);
  fs.renameSync(path.join(wt, 'knowledge/prds/add-x.md'), path.join(wt, 'knowledge/prds/a$(x).md'));
  assert.equal(ask(wt), `${OUT}?`);
});

// ---------- second review of 2.9.0 ----------
const REPORT_OK = d => reportState(path.join(d, 'openspec/changes/add-x/verify.md'));

test('change-close: OK covers everything - a linked node_modules does not count as code, a committed one does', () => {
  const { d, wt } = built({ prd: null, tasks: null });
  w(d, 'packs/a/index.js', '1\n'); fs.appendFileSync(path.join(d, '.git/info/exclude'), 'packs/\n');
  fs.symlinkSync(path.join(d, 'packs'), path.join(wt, 'node_modules'), 'junction');
  okFor(wt);
  archive(wt, 'add-x'); git(wt, 'add', '--', 'openspec'); git(wt, 'commit', '-q', '-m', 'archive add-x');
  assert.equal(ask(wt), null);
  fs.unlinkSync(path.join(wt, 'node_modules'));
  w(wt, 'node_modules/evil/index.js', '1\n'); git(wt, 'add', '-f', 'node_modules'); git(wt, 'commit', '-q', '-m', 'packages');
  assert.equal(ask(wt), `${OUT}?`);
});

test('change-close: Approved code not committed - the OK names the files that must be committed or removed', () => {
  const { wt } = built({ prd: null, tasks: null });
  w(wt, 'src/x.js', '2\n');
  assert.deepEqual(okFor(wt).uncommitted, ['src/x.js']);
  git(wt, 'commit', '-q', '-am', 'code');
  assert.deepEqual(okFor(wt).uncommitted, []);
});

test('quality-gates: Question changed since it was shown - also when only the code changed', () => {
  const { wt } = built({ prd: null, tasks: null });
  const id = okQuestion(facts({ dir: wt, change: 'add-x' })).id;
  w(wt, 'src/x.js', '2\n');
  assert.throws(() => recordOk({ dir: wt, change: 'add-x', id }), /the question changed/);
});

test('change-close: OK taken back - gone from the report too, and a wrong name says so', () => {
  const { wt } = built({ prd: null, tasks: null });
  okFor(wt);
  assert.ok(REPORT_OK(wt).ok);
  assert.match(cli(wt, 'take-back', '--change', 'add-x').stdout, /taken back/);
  assert.equal(REPORT_OK(wt).ok, undefined);
  assert.match(cli(wt, 'take-back', '--change', 'add-y').stdout, /no OK was saved for add-y/);
  assert.equal(cli(wt, 'take-back', '--change', '../x').status, 1);
  okFor(wt);
  archived(wt);
  assert.equal(ask(wt), null);
  assert.match(cli(wt, 'take-back', '--change', facts({ dir: wt, change: 'add-x' }).folder).stdout, /taken back/, 'after the archive, by its folder');
  assert.equal(ask(wt), `${OUT}?`);
});

test('change-close: Left out stays left out - also when the OK stops counting before close is done', () => {
  const { d, wt } = built({ tasks: null });
  okFor(wt, { leaveOut: ['prd'] });
  archived(wt);
  git(d, 'merge', '-q', '--ff-only', 'wt/add-x'); git(d, 'push', '-q');
  summary({ dir: d, change: 'add-x' }); // the worktree is still there
  w(d, 'src/other.js', '1\n'); git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'other work');
  assert.doesNotMatch(ask(d), /PRD/);
  const c = built({ tasks: null }).wt;
  okFor(c);
  archived(c);
  mark({ dir: c, change: 'add-x', leaveOut: ['prd'] });
  assert.ok(!facts({ dir: c, change: 'add-x' }).agreed.some(s => s.kind === 'prd'), 'left out at close: no longer agreed');
});

test('change-close: PRD and milestone finished - mark gives a commit message without quotes', () => {
  const { wt } = built();
  archived(wt);
  assert.match(cli(wt, 'mark', '--change', 'add-x').stdout, /^commit message: Mark the PRD Add x as Shipped and milestone M5 \(Better x\) as done$/m);
});

test('change-close: OK recorded - a staged report that changed again is no problem', () => {
  const { wt } = built({ prd: null, tasks: null });
  const rel = 'openspec/changes/add-x/verify.md', file = path.join(wt, rel);
  fs.appendFileSync(file, '\nstaged\n'); git(wt, 'add', rel); fs.appendFileSync(file, '\nagain\n');
  assert.ok(okFor(wt).text);
});
