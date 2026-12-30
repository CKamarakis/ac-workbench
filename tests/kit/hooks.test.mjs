import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gate, reminder } from '../../plugins/kit/hooks/archive-gate.mjs';
import { handle } from '../../plugins/kit/hooks/after-archive.mjs';
import { addDecision, later } from '../../plugins/kit/scripts/decisions.mjs';
import { runVerify, addFinding, addOverride } from '../../plugins/kit/scripts/verify.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const hooks = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'plugins', 'kit', 'hooks');
const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
function kitProject(kit = true) {
  const d = tmpDir('kit-hooks-');
  if (kit) w(d, '.claude/kit.json', '{"project_type":"none"}');
  w(d, 'openspec/changes/add-x/proposal.md', '# P\n');
  w(d, 'package.json', '{"scripts":{}}');
  return d;
}
const reg = { project_types: { none: { tests: [{ script: 'test', required: false }], missing_required: 'advisory', advisory: [] } } };
const bash = command => ({ tool_name: 'Bash', tool_input: { command } });

// 3.1 archive gate
test('archive without verify is blocked with the fix', () => {
  const d = kitProject();
  assert.match(gate(bash('openspec archive add-x --yes'), d), /has no verify report\. Run \/kit:verify first/);
  assert.match(gate(bash('"$(npm prefix -g)/openspec" archive --yes add-x'), d), /Run \/kit:verify first/);
});

test('archive after pass or override is allowed; fail is blocked with the items', () => {
  const d = kitProject();
  runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  assert.equal(gate(bash('openspec archive add-x'), d), null);
  addFinding({ dir: d, change: 'add-x', source: 'security', severity: 'high', text: 'x' });
  assert.match(gate(bash('openspec archive add-x'), d), /verify failed for "add-x" \(security review \(high\)\)/);
  addOverride({ dir: d, change: 'add-x', item: 'S1', reason: 'accepted risk' });
  assert.equal(gate(bash('openspec archive add-x'), d), null);
});

// change-reports 2.3 (spec: change-reports "Reports are never required")
test('Just archive: a passing change with no report.md archives, and no report is mentioned', () => {
  const d = kitProject();
  runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  assert.equal(fs.existsSync(path.join(d, 'openspec', 'changes', 'add-x', 'report.md')), false);
  assert.equal(gate(bash('openspec archive add-x --yes'), d), null);
  assert.equal(gate(bash('mv openspec/changes/add-x openspec/changes/archive/2026-11-30-add-x'), d), null);
  fs.rmSync(path.join(d, 'openspec', 'changes', 'add-x', 'verify.md'));
  assert.doesNotMatch(gate(bash('openspec archive add-x'), d), /report\.md|\/kit:report/);
});

// openspec-2-migration D11 (spec: quality-gates "Archive gate"): the archive skill moves the folder itself
test('quality-gates: Archive by moving the folder', () => {
  const d = kitProject();
  const ps = command => ({ tool_name: 'PowerShell', tool_input: { command } });
  const mvAbs = `mv "${path.join(d, 'openspec', 'changes', 'add-x')}" "${path.join(d, 'openspec', 'changes', 'archive', '2026-11-28-add-x')}"`;
  assert.match(gate(bash('mv openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x'), d), /has no verify report/);
  assert.match(gate(bash(mvAbs), d), /has no verify report/);
  assert.match(gate(ps('Move-Item -Path "openspec\\changes\\add-x" -Destination "openspec\\changes\\archive\\2026-11-28-add-x"'), d), /has no verify report/);
  runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  assert.equal(gate(bash('mv openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x'), d), null);
});

// verify (code review on group 7): the skill's first step, and more ways to write the move
test('quality-gates: the archive skill is stopped at its first step, before any main spec is synced', () => {
  const d = kitProject();
  assert.match(gate(bash('openspec instructions archive --change "add-x" --json'), d), /has no verify report/);
  assert.match(gate(bash('openspec instructions archive add-x'), d), /has no verify report/);
  assert.equal(gate(bash('openspec instructions specs --change add-x --json'), d), null, 'propose and sync use other instructions');
  runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  assert.equal(gate(bash('openspec instructions archive --change add-x --json'), d), null);
});

test('quality-gates: moves written with cd, -t, or over several lines are still archives', () => {
  const d = kitProject();
  for (const c of [
    'cd openspec/changes && mv add-x archive/2026-11-28-add-x',
    'cd openspec/changes; mv add-x archive/2026-11-28-add-x',
    'mv -t openspec/changes/archive openspec/changes/add-x',
    'mv openspec/changes/add-x \\\n  openspec/changes/archive/2026-11-28-add-x',
    'Move-Item openspec\\changes\\add-x `\n  openspec\\changes\\archive\\2026-11-28-add-x',
    'Set-Location openspec\\changes; Move-Item -Path add-x -Destination archive\\2026-11-28-add-x',
  ]) assert.match(gate(bash(c), d) ?? '', /has no verify report/, c);
});

test('separate commands never combine into an archive', () => {
  const d = kitProject();
  assert.equal(gate(bash('mv a.txt b.txt && ls openspec/changes/add-x openspec/changes/archive'), d), null);
  assert.equal(gate(bash('mv a.txt b.txt; echo openspec/changes/add-x openspec/changes/archive/x'), d), null);
});

// github-issue-fixes 2.1 (spec: quality-gates "Archive commands count only as the command itself"; issue #4)
test('quality-gates: Words in a commit message', () => {
  const d = kitProject();
  for (const c of [
    'git commit -m "notes: run openspec archive add-x later"',
    "git commit -m 'openspec instructions archive --change add-x'",
    'echo openspec archive add-x',
    'git commit -m "x" -m "then mv openspec/changes/add-x openspec/changes/archive/y"',
  ]) assert.equal(gate(bash(c), d), null, c);
});

test('quality-gates: Separator inside quotes', () => {
  const d = kitProject();
  assert.equal(gate(bash('echo "done; openspec archive add-x"'), d), null);
  assert.equal(gate(bash('echo "a && openspec archive add-x | tee"'), d), null);
  assert.equal(gate(bash('echo "say \\"hi\\"; openspec archive add-x"'), d), null, 'escaped quote inside double quotes');
});

test('quality-gates: Real archive after another command', () => {
  const d = kitProject();
  for (const c of [
    'git status && openspec archive add-x --yes',
    'git commit -m "plan; archive" && openspec archive add-x',
    '"$(npm prefix -g)/openspec" archive --yes add-x',
    '& "C:\\Users\\me\\AppData\\Roaming\\npm\\openspec.cmd" archive add-x',
    'npx openspec archive add-x',
    'FORCE_COLOR=0 openspec instructions archive --change=add-x --json',
  ]) assert.match(gate(bash(c), d) ?? '', /has no verify report/, c);
});

// github-issue-fixes verify S1: an openspec run counts wherever it is, except in a printing command's text
test('quality-gates: Archive through a wrapper', () => {
  const d = kitProject();
  for (const c of [
    'npx -y openspec archive add-x',
    'npx --yes @fission-ai/openspec archive add-x',
    'bash -c "openspec archive add-x"',
    "sh -c 'cd . && openspec archive add-x'",
    'pwsh -Command "openspec archive add-x"',
    'cmd /c openspec archive add-x',
    'env FORCE_COLOR=0 openspec archive add-x',
    'time openspec archive add-x',
    'pnpm exec openspec archive add-x',
    '(openspec archive add-x)',
    'echo $(openspec archive add-x)',
    'echo "result: $(openspec archive add-x)"',
    'echo `openspec archive add-x`',
    'if true; then openspec archive add-x; fi',
    'true & openspec archive add-x',
    'openspec --no-color archive add-x',
    'openspec archive --store s add-x',
    'bash -c "openspec instructions archive --change add-x"',
    'git commit -m "C:\\temp\\"; openspec archive add-x',
  ]) assert.match(gate(bash(c), d) ?? '', /has no verify report/, c);
  for (const c of ["echo '$(openspec archive add-x)'", 'npm test 2>&1 | tee out.txt', 'gh issue comment 4 --body "fixed: openspec archive add-x is gated"'])
    assert.equal(gate(bash(c), d), null, c);
});

test('quality-gates: Backslash before a quote in PowerShell', () => {
  const d = kitProject();
  const ps = command => ({ tool_name: 'PowerShell', tool_input: { command } });
  for (const c of [
    'Get-ChildItem "openspec\\changes\\"; openspec archive add-x',
    'Write-Output "C:\\x\\"; openspec archive add-x',
    '& "C:\\Users\\me\\AppData\\Roaming\\npm\\openspec.cmd" archive add-x',
    'Write-Output "$(openspec archive add-x)"',
  ]) assert.match(gate(ps(c), d) ?? '', /has no verify report/, c);
  for (const c of ['git commit -m "say `"hi`"; openspec archive add-x"', "Write-Output 'openspec archive add-x'"])
    assert.equal(gate(ps(c), d), null, c);
});

test('a move of something else is not an archive', () => {
  const d = kitProject();
  assert.equal(gate(bash('mv openspec/changes/add-x/notes.md /tmp/notes.md'), d), null);
  assert.equal(gate(bash('mv openspec/changes/add-x openspec/changes/add-y'), d), null);
  assert.equal(gate(bash('mv openspec/changes/archive/old openspec/changes/archive/old2'), d), null);
  assert.equal(gate(bash('git mv docs/a.md docs/b.md'), d), null);
});

test('gate does nothing outside kit projects or for other commands', () => {
  assert.equal(gate(bash('openspec archive add-x'), kitProject(false)), null);
  const d = kitProject();
  assert.equal(gate(bash('openspec status --change add-x'), d), null);
  assert.equal(gate(bash('openspec archive'), d), null);
  assert.equal(gate({ tool_name: 'Edit', tool_input: { command: 'openspec archive add-x' } }, d), null);
  assert.equal(gate(bash('openspec archive unknown-change'), d), null);
});

test('gate script end to end: deny JSON on stdout', () => {
  const d = kitProject();
  const r = spawnSync(process.execPath, [path.join(hooks, 'archive-gate.mjs')], { input: JSON.stringify(bash('openspec archive add-x')), env: { ...process.env, CLAUDE_PROJECT_DIR: d }, encoding: 'utf8' });
  const out = JSON.parse(r.stdout);
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /\/kit:verify/);
});

// build-readiness 5.4: reminder about open decisions on an allowed archive
test('pass + 2 open decisions -> allowed, with a reminder; pass + 0 open -> no output; no verify -> still denied', () => {
  const d = kitProject();
  assert.match(gate(bash('openspec archive add-x'), d), /Run \/kit:verify first/);
  assert.equal(reminder(bash('openspec archive add-x'), d), null, 'denied archives get no reminder');
  runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  assert.equal(gate(bash('openspec archive add-x'), d), null);
  assert.equal(reminder(bash('openspec archive add-x'), d), null, 'nothing open: nothing to say before the archive');
  for (const t of ['a', 'b']) addDecision({ dir: d, change: 'add-x', kind: 'confirm', text: t, from: 'x' });
  later({ dir: d, change: 'add-x', id: 'D1' });
  assert.equal(gate(bash('openspec archive add-x'), d), null, 'open decisions never block');
  assert.match(reminder(bash('openspec archive add-x'), d), /2 decisions still open since \d{4}-\d\d-\d\d .*the archive is not blocked/);
  assert.equal(reminder(bash('openspec list'), d), null);
  const out = spawnSync(process.execPath, [path.join(hooks, 'archive-gate.mjs')], { input: JSON.stringify({ ...bash('openspec archive add-x'), cwd: d }), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: d } });
  const j = JSON.parse(out.stdout);
  assert.equal(j.hookSpecificOutput.permissionDecision, undefined);
  assert.match(j.hookSpecificOutput.additionalContext, /2 decisions still open/);
});

// offer-close-after-archive 1.2 (spec: quality-gates "Docs page rebuild at archive", "Close question only after a finished
// archive"): once the change is archived, the agent is told to ask whether to close it now
const passing = () => { const d = kitProject(); runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) }); return d; };
let toolCall = 0;
/** The hook around one command: before it, what it does to the folders (`act`), and after it. */
function around(command, d, act = () => {}, { tool = 'Bash', cwd = d, root = d, after = 'PostToolUse' } = {}) {
  const ev = { tool_name: tool, tool_input: { command }, cwd, tool_use_id: `toolu_test${process.pid}_${++toolCall}` };
  const env = { CLAUDE_PROJECT_DIR: root };
  assert.equal(handle({ ...ev, hook_event_name: 'PreToolUse' }, env), null, 'nothing is said before the command');
  act();
  return handle({ ...ev, hook_event_name: after }, env);
}
const moveIt = (d, date = '2026-12-27') => () => {
  fs.mkdirSync(path.join(d, 'openspec/changes/archive'), { recursive: true });
  fs.renameSync(path.join(d, 'openspec/changes/add-x'), path.join(d, `openspec/changes/archive/${date}-add-x`));
};
const CONFIG = 'schema: spec-driven\nlifecycle:\n  actions:\n    kit-close:\n      instructions: |\n        Run /kit:close.\n  triggers:\n    - on: change.archive.completed\n      action: kit-close\n      mode: suggest\n';

test('quality-gates: Project with a docs page - after the archive the agent asks to close, which rebuilds the docs page', () => {
  const d = kitProject();
  w(d, 'knowledge/docs/index.html', '<html></html>');
  const m = around('openspec archive add-x', d, moveIt(d));
  assert.match(m, /"add-x" is archived now/);
  assert.match(m, /ask once whether to close it now/);
  assert.match(m, /On a yes, run \/kit:close add-x yourself/);
  assert.match(m, /On a no, run `node ".*\/scripts\/close\.mjs" not-now --dir ".*" --change add-x`/);
  assert.match(m, /rebuilds the docs page/);
});

test('quality-gates: Project without docs - the close question has no docs page step', () => {
  const d = kitProject();
  const m = around('openspec archive add-x', d, moveIt(d));
  assert.match(m, /\/kit:close add-x/);
  assert.doesNotMatch(m, /docs page|same question/);
});

test('change-close: OK covers everything - after the archive the agent checks the saved OK before it asks', async () => {
  const d = kitProject();
  assert.doesNotMatch(around('openspec archive add-x', d, moveIt(d)), /OK before merge/);
  const e = kitProject();
  spawnSync('git', ['init', '-q'], { cwd: e });
  const { writeAgreement } = await import('../../plugins/kit/scripts/agreement.mjs');
  writeAgreement(e, 'add-x', { code: 'x', keys: [], leftOut: [] });
  const m = around('openspec archive add-x', e, moveIt(e));
  assert.match(m, /OK before merge/);
  assert.match(m, /close\.mjs" facts --dir ".*" --change add-x/);
  assert.match(m, /"agreed" line[^.]*run \/kit:close add-x without asking/);
});

test('quality-gates: Close action configured - the archive workflow\'s own offer is the same question', () => {
  const d = kitProject();
  w(d, 'openspec/config.yaml', CONFIG);
  assert.match(around('openspec archive add-x', d, moveIt(d)), /same question, so ask only once/);
});

test('quality-gates: First step of the archive skill, Archive failed - nothing moved, so no close message', () => {
  const d = kitProject();
  assert.equal(around('openspec instructions archive --change add-x --json', d), null);
  assert.equal(around('openspec archive add-x --yes', d, () => {}, { after: 'PostToolUseFailure' }), null);
  w(d, 'openspec/changes/archive/2026-01-01-add-x/proposal.md', '# P\n');
  assert.equal(around('mv "$ROOT" "$DIR/archive/2026-12-27-add-x" || true', d), null, 'an older archive of the same name');
});

test('quality-gates: Move written with variables - every way of writing the archive counts', () => {
  for (const [c, tool] of [
    ['mv "$ROOT" "$DIR/archive/2026-12-27-add-x"'],
    ['mv "$ROOT" \\\n  "$DIR/archive/2026-12-27-add-x"'],
    ['mv "$ROOT" "$DIR/archive/$(date +%F)-add-x"'],
    ['if [ -e "$T" ]; then exit 1; else mv "$ROOT" "$DIR/archive/2026-12-27-add-x"; fi'],
    ['git mv openspec/changes/add-x openspec/changes/archive/2026-12-27-add-x'],
    ['openspec archive "$NAME" --yes'],
    ['Move-Item -Destination "$dir\\archive\\2026-12-27-add-x" -Path $root', 'PowerShell'],
  ]) { const d = kitProject(); assert.match(around(c, d, moveIt(d), { tool }) ?? '', /\/kit:close add-x/, c); }
});

test('quality-gates: Archive worked, a later part of the command failed - the close question still comes', () => {
  const d = kitProject();
  assert.match(around('openspec archive add-x --yes && npm test', d, moveIt(d), { after: 'PostToolUseFailure' }), /\/kit:close add-x/);
});

test('quality-gates: Reading the archive - reading, renaming or adding to an archived change sends nothing', () => {
  const d = kitProject();
  moveIt(d)();
  const at = p => path.join(d, 'openspec/changes', p);
  w(d, 'openspec/changes/add-y/proposal.md', '# P\n'); // something active, so the hook does look
  assert.equal(around('ls openspec/changes/archive/2026-12-27-add-x', d), null);
  assert.equal(around('openspec archive add-x --help', d), null);
  assert.equal(around('mv "$NOTES" openspec/changes/archive/2026-12-27-add-x', d, () => w(d, 'openspec/changes/archive/2026-12-27-add-x/notes.md', 'n')), null);
  assert.equal(around('mv "$D/archive/2026-12-27-add-x" "$D/archive/2026-12-28-add-x"', d, () => fs.renameSync(at('archive/2026-12-27-add-x'), at('archive/2026-12-28-add-x'))), null, 'a rename');
  assert.equal(around('cp -r openspec/changes/add-y openspec/changes/archive/2026-12-28-add-y', d, () => fs.cpSync(at('add-y'), at('archive/2026-12-28-add-y'), { recursive: true })), null, 'a copy: still active');
});

test('after-archive: a merge back that brings the archive in is no new archive (this change\'s own name has "archive" in it)', () => {
  const d = kitProject();
  assert.equal(around('git merge --ff-only wt/offer-close-after-archive', d, moveIt(d)), null);
  assert.equal(around('git -C . pull origin archive', kitProject()), null);
});

test('after-archive: a real archive next to a git command still counts (group 2 review)', () => {
  for (const c of [
    'openspec archive add-x --yes && git commit -m "archive add-x, ready to merge"',
    'openspec archive add-x --yes && git checkout -b foo',
    'mv "$ROOT" "$DIR/archive/2026-12-27-add-x"; git stash list',
  ]) { const d = kitProject(); assert.match(around(c, d, moveIt(d)) ?? '', /\/kit:close add-x/, c); }
});

test('after-archive: another session\'s archive in its own worktree isn\'t reported here', () => {
  const p = withWorktree();
  assert.equal(around('grep -r archive docs', p.main, moveIt(p.wt)), null);
  const q = withWorktree();
  assert.match(around(`cd ${q.wt.replace(/\\/g, '/')} && mv "$ROOT" "$DIR/archive/2026-12-27-add-x"`, q.main, moveIt(q.wt)), /\/kit:close add-x/);
});

test('quality-gates: Name with shell characters - no command is built from it (verify S1)', () => {
  const d = kitProject();
  w(d, 'openspec/changes/x$(id)/proposal.md', '# P\n');
  const move = () => { fs.mkdirSync(path.join(d, 'openspec/changes/archive'), { recursive: true }); fs.renameSync(path.join(d, 'openspec/changes/x$(id)'), path.join(d, 'openspec/changes/archive/2026-12-27-x$(id)')); };
  assert.equal(around('mv "$ROOT" "$DIR/archive/2026-12-27-$N"', d, move), null);
});

test('after-archive: a merge back sends nothing, whatever else the command says (verify X2, C18, C24)', () => {
  for (const c of [
    'git merge wt/add-x -m "Merge openspec archive of add-x"',
    'git merge --ff-only wt/add-x && echo "openspec archive of add-x merged"',
    'git merge wt/add-x; grep -rn "openspec archive" docs',
    'git merge --ff-only wt/add-x && mv notes.txt archive/',
  ]) {
    const p = withWorktree();
    moveIt(p.wt)(); // archived in its worktree before the merge
    assert.equal(around(c, p.main, moveIt(p.main)), null, c);
  }
});

test('after-archive: an archive command in quotes still counts next to a git command (verify C14, C24)', () => {
  for (const [c, tool] of [
    ['git switch wt/add-x && "C:/tools/openspec.cmd" archive add-x --yes'],
    ['git checkout main && bash -c "openspec archive add-x --yes"'],
    ['git checkout main && cmd /c "openspec archive add-x"'],
    ['git pull; $out = "$(openspec archive add-x -y)"'],
    ["git pull # don't rebase\nopenspec archive add-x -y\necho 'ok'"],
    ['git pull; & "C:/tools/openspec.cmd" archive add-x', 'PowerShell'],
  ]) { const d = kitProject(); assert.match(around(c, d, moveIt(d), { tool }) ?? '', /\/kit:close add-x/, c); }
});

test('after-archive: a change name used before gets its dated folder in both commands (verify C6)', () => {
  const d = kitProject();
  w(d, 'openspec/changes/archive/2026-01-01-add-x/proposal.md', '# P\n');
  const m = around('openspec archive add-x', d, moveIt(d));
  assert.match(m, /\/kit:close 2026-12-27-add-x yourself/);
  assert.match(m, /--change 2026-12-27-add-x`/);
});

test('after-archive: silent outside kit projects, without a tool call ID and for other tools', () => {
  const d = kitProject(false);
  assert.equal(around('openspec archive add-x', d, moveIt(d)), null);
  const e = kitProject();
  const ev = { ...bash('openspec archive add-x'), cwd: e };
  handle({ ...ev, hook_event_name: 'PreToolUse' }, {}); moveIt(e)();
  assert.equal(handle({ ...ev, hook_event_name: 'PostToolUse' }, {}), null);
  assert.equal(handle({ tool_name: 'Read', tool_input: { file_path: 'archive' }, tool_use_id: 'x', cwd: e, hook_event_name: 'PostToolUse' }, {}), null);
  assert.equal(handle({ ...ev, tool_use_id: '../../x', hook_event_name: 'PreToolUse' }, {}), null, 'an ID that is not a plain name writes no file');
});

test('after-archive: a worktree archive is seen from a session in the worktree and from the main checkout', () => {
  for (const from of ['wt', 'main']) {
    const p = withWorktree();
    const m = around('openspec archive add-x', p.wt, moveIt(p.wt), { cwd: p[from], root: p.main });
    assert.equal((m.match(/is archived now/g) ?? []).length, 1, from);
    assert.ok(m.includes(`--dir "${p.wt.replace(/\\/g, '/')}"`), from);
  }
});

test('after-archive: through the hook itself, registered before and after the command, leaving no file behind', () => {
  const d = kitProject();
  const id = `toolu_test${process.pid}_run`;
  const run = input => spawnSync(process.execPath, [path.join(hooks, 'after-archive.mjs')], { input, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: d } });
  const ev = { ...bash('openspec archive add-x'), cwd: d, tool_use_id: id };
  assert.equal(run(JSON.stringify({ ...ev, hook_event_name: 'PreToolUse' })).stdout, '');
  moveIt(d)();
  const out = JSON.parse(run(JSON.stringify({ ...ev, hook_event_name: 'PostToolUse' })).stdout).hookSpecificOutput;
  assert.equal(out.hookEventName, 'PostToolUse');
  assert.match(out.additionalContext, /\/kit:close add-x/);
  assert.equal(fs.readdirSync(os.tmpdir()).some(n => n.includes(id)), false);
  const bad = run('not json');
  assert.deepEqual([bad.stdout, bad.status], ['', 0], 'never breaks the session');
  const cfg = JSON.parse(fs.readFileSync(path.join(hooks, 'hooks.json'), 'utf8')).hooks;
  for (const e of ['PreToolUse', 'PostToolUse', 'PostToolUseFailure']) assert.ok(cfg[e].some(x => x.matcher === 'Bash|PowerShell' && x.hooks.some(h => /after-archive\.mjs/.test(h.command))), e);
});

test('quality-gates: the reminder before the archive no longer mentions close, and still names open decisions', () => {
  const d = passing();
  fs.mkdirSync(path.join(d, 'knowledge', 'docs'), { recursive: true });
  for (const t of ['a', 'b']) addDecision({ dir: d, change: 'add-x', kind: 'confirm', text: t, from: 'x' });
  const r = reminder(bash('openspec archive add-x'), d);
  assert.match(r, /2 decisions still open/);
  assert.doesNotMatch(r, /kit:close|docs page/);
});

// ---------- explore-stage 3.3: reminder hook (spec explore-record "Reminder when the next stage starts") ----------
import { reminder as exploreReminder } from '../../plugins/kit/hooks/explore-reminder.mjs';
import { isKitProject, projectDir } from '../../plugins/kit/hooks/kit-project.mjs';

test('L17: one shared "kit project" check and project-dir lookup for the hooks', () => {
  const d = tmpDir('kit-hooks-shared-');
  assert.equal(isKitProject(d), false);
  assert.equal(isKitProject(null), false);
  fs.mkdirSync(path.join(d, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(d, '.claude', 'kit.json'), '{}');
  assert.equal(isKitProject(d), true);
  assert.equal(projectDir({ cwd: '/from/event' }, { CLAUDE_PROJECT_DIR: '/from/env' }), '/from/env');
  assert.equal(projectDir({ cwd: '/from/event' }, {}), '/from/event');
  assert.equal(projectDir({}, {}), process.cwd());
  for (const f of ['archive-gate.mjs', 'after-archive.mjs', 'explore-reminder.mjs', 'tool-review-reminder.mjs']) {
    const src = fs.readFileSync(path.join(hooks, f), 'utf8');
    assert.doesNotMatch(src, /CLAUDE_PROJECT_DIR \|\|/, `${f} uses projectDir()`);
    assert.doesNotMatch(src, /'kit\.json'/, `${f} uses isKitProject()`);
  }
});

// github-issue-fixes 1.2 (spec: quality-gates "Archive gate reads the session's project folder"; issue #4)
function withWorktree({ wtStamp = true } = {}) {
  const main = kitProject();
  const wt = path.join(main, '.claude', 'worktrees', 'add-x');
  if (wtStamp) w(wt, '.claude/kit.json', '{"project_type":"none"}');
  w(wt, 'openspec/changes/add-x/proposal.md', '# P\n');
  w(wt, 'package.json', '{"scripts":{}}');
  return { main, wt };
}
const gateRun = (ev, env) => {
  const r = spawnSync(process.execPath, [path.join(hooks, 'archive-gate.mjs')], { input: JSON.stringify(ev), env: { ...process.env, ...env }, encoding: 'utf8' });
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput?.permissionDecision ?? 'allow' : 'allow';
};

test('quality-gates: Archive from a worktree whose verify passed', () => {
  const { main, wt } = withWorktree();
  runVerify({ dir: wt, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  assert.equal(projectDir({ cwd: wt }, { CLAUDE_PROJECT_DIR: main }), wt);
  assert.equal(projectDir({ cwd: path.join(wt, 'openspec', 'changes') }, { CLAUDE_PROJECT_DIR: main }), wt, 'a folder inside the worktree');
  assert.equal(gateRun({ ...bash('openspec archive add-x'), cwd: wt }, { CLAUDE_PROJECT_DIR: main }), 'allow');
});

test('quality-gates: Archive from a worktree without verify', () => {
  const { main, wt } = withWorktree();
  runVerify({ dir: main, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  assert.equal(gateRun({ ...bash('openspec archive add-x'), cwd: wt }, { CLAUDE_PROJECT_DIR: main }), 'deny');
});

test('quality-gates: Worktree without its own kit stamp', () => {
  const { main, wt } = withWorktree({ wtStamp: false });
  assert.equal(isKitProject(wt, { CLAUDE_PROJECT_DIR: main }), true);
  assert.equal(isKitProject(wt, {}), false);
  assert.equal(isKitProject(kitProject(false), { CLAUDE_PROJECT_DIR: main }), false, 'a folder outside the started-in one');
  assert.equal(gateRun({ ...bash('openspec archive add-x'), cwd: wt }, { CLAUDE_PROJECT_DIR: main }), 'deny');
});

// github-issue-fixes verify S2: an archive aimed at another checkout is checked against that checkout
test('quality-gates: Archive aimed at the main checkout', () => {
  const { main, wt } = withWorktree();
  w(main, 'openspec/changes/add-x/proposal.md', '# P\n');
  runVerify({ dir: wt, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  const m = main.replace(/\\/g, '/');
  assert.equal(gate(bash('openspec archive add-x'), wt), null, 'the worktree copy passed');
  for (const c of [
    `mv ${m}/openspec/changes/add-x ${m}/openspec/changes/archive/2026-11-29-add-x`,
    `cd ${m} && openspec archive add-x`,
    `cd "${m}/openspec/changes" && openspec archive add-x --yes`,
  ]) assert.match(gate(bash(c), wt) ?? '', /has no verify report/, c);
  assert.match(gate(bash('cd openspec/changes && openspec archive add-x'), main) ?? '', /has no verify report/, 'a cd inside the project still finds it');
});

test('quality-gates: Session in the main checkout', () => {
  const { main } = withWorktree();
  assert.equal(projectDir({ cwd: main }, { CLAUDE_PROJECT_DIR: main }), main);
  assert.equal(projectDir({ cwd: path.join(main, 'openspec', 'changes', 'add-x') }, { CLAUDE_PROJECT_DIR: main }), main);
  assert.equal(gateRun({ ...bash('openspec archive add-x'), cwd: main }, { CLAUDE_PROJECT_DIR: main }), 'deny');
});

test('explore reminder: next-stage prompts in a kit project get one line; others and non-kit folders get nothing', () => {
  const kit = tmpDir('kit-hooks-explore-');
  fs.mkdirSync(path.join(kit, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(kit, '.claude', 'kit.json'), '{}');
  for (const p of ['/kit:prd', '/openspec-propose loose-ends', '  /kit:next --change x']) assert.match(exploreReminder({ prompt: p }, kit), /^Kit reminder: if this session explored something/);
  assert.equal(exploreReminder({ prompt: 'what does this function do?' }, kit), null);
  assert.equal(exploreReminder({ prompt: '/kit:prdx' }, kit), null);
  // openspec-2-migration: the 2.x skill name only, not a longer name or the removed 1.x command
  for (const p of ['/openspec-proposex', '/openspec-propose-change', '/opsx:proposex']) assert.equal(exploreReminder({ prompt: p }, kit), null, p);
  assert.match(exploreReminder({ prompt: '/openspec-propose' }, kit), /\/openspec-explore/);
  // verify (code review): a project still on 1.x skills keeps the reminder
  assert.match(exploreReminder({ prompt: '/opsx:propose add-x' }, kit), /^Kit reminder/);
  assert.equal(exploreReminder({ prompt: '/kit:prd' }, tmpDir('kit-hooks-plain-')), null);
  const run = (input, dir) => spawnSync(process.execPath, [path.join(hooks, 'explore-reminder.mjs')], { input, env: { ...process.env, CLAUDE_PROJECT_DIR: dir }, encoding: 'utf8' });
  let r = run(JSON.stringify({ hook_event_name: 'UserPromptSubmit', prompt: '/kit:prd' }), kit);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /\/kit:explore-record/);
  r = run('not json', kit);
  assert.equal(r.status, 0, 'never blocks on bad input');
  assert.equal(r.stdout, '');
});

// build-safeguards 3.1: a high-risk change without the user's OK gets a reminder at archive, never a block
test('archive of a high-risk change without the OK: allowed, with an OK reminder', async () => {
  const { writeSafeguards } = await import('../../plugins/kit/scripts/ready.mjs');
  const { setOk } = await import('../../plugins/kit/scripts/verify.mjs');
  const d = kitProject();
  fs.writeFileSync(path.join(d, 'openspec/changes/add-x/design.md'), '# Design\n');
  writeSafeguards({ dir: d, change: 'add-x', ratings: { reach: { level: 'high', why: 'r' }, undo: { level: 'low', why: 'u' }, safety: { level: 'low', why: 's' } } });
  runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  assert.equal(gate(bash('openspec archive add-x'), d), null);
  assert.match(reminder(bash('openspec archive add-x'), d), /OK before merge isn't recorded yet .*the archive is not blocked/);
  setOk({ dir: d, change: 'add-x' });
  assert.doesNotMatch(reminder(bash('openspec archive add-x'), d) ?? '', /OK before merge/);
});

// build-safeguards 4.3 (spec: tool-review "Review reminder at session start")
test('tool review reminder: Review due, Not due, Other project; exit 0 always', async () => {
  const { reminder: toolReminder } = await import('../../plugins/kit/hooks/tool-review-reminder.mjs');
  const yaml = date => `tools:\n  - name: superpowers\n    status: trial\n    reviewed_on: ${date}\n  - name: old\n    status: dropped\n    reviewed_on: 2020-01-01\n`;
  const now = Date.parse('2026-10-18');
  const due = tmpDir('kit-trr-');
  fs.writeFileSync(path.join(due, 'toolkit.yaml'), yaml('2026-09-06'));
  assert.equal(toolReminder(due, now), 'Kit reminder: tell the user in one line: "Tool review due (oldest: superpowers, 42 days): run /kit:tool-review".');
  const fresh = tmpDir('kit-trr-');
  fs.writeFileSync(path.join(fresh, 'toolkit.yaml'), yaml('2026-10-01'));
  assert.equal(toolReminder(fresh, now), null, 'Not due: within 30 days; the dropped tool is ignored');
  assert.equal(toolReminder(tmpDir('kit-trr-'), now), null, 'Other project: no toolkit.yaml');
  const run = (dir, input) => spawnSync(process.execPath, [path.join(hooks, 'tool-review-reminder.mjs')], { input, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
  const r = run(due, JSON.stringify({ hook_event_name: 'SessionStart' }));
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Tool review due \(oldest: superpowers, \d+ days\)/);
  assert.equal(run(due, 'not json').status, 0, 'a bad event never fails the session');
  assert.equal(run(tmpDir('kit-trr-'), '{}').stdout, '');
});

const gitIn = d => (...a) => assert.equal(spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: d }).status, 0, a.join(' '));
const verifyX = d => runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
const archiveX = d => gate(bash('openspec archive add-x'), d);

test('quality-gates: Code edited after verify', () => {
  const d = kitProject(); const g = gitIn(d);
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  verifyX(d);
  w(d, 'src/a.js', 'y\n');
  assert.match(archiveX(d), /code changed after \/kit:verify for "add-x" \(verified at \w+; changed since: src\/a\.js\)\. Re-run \/kit:verify/);
  g('commit', '-q', '-am', 'fix');
  assert.match(archiveX(d), /changed since: src\/a\.js/);
  w(d, 'src/new.js', 'n\n'); // a new file counts too
  assert.match(archiveX(d), /src\/new\.js/);
});

test('quality-gates: Plan, notes and report edits after verify', () => {
  const d = kitProject(); const g = gitIn(d);
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  verifyX(d);
  w(d, 'openspec/changes/add-x/tasks.md', '- [x] t\n'); w(d, 'knowledge/notes/n.md', 'n\n');
  w(d, '.claude/kit.json', '{"project_type":"none","reports":"local"}'); w(d, '.gitignore', 'x\n');
  assert.equal(archiveX(d), null);
  g('add', '-A'); g('commit', '-q', '-m', 'report');
  assert.equal(archiveX(d), null);
});

test("quality-gates: Project's own records after verify - paths in verify.not_code don't block, other files still do", () => {
  const d = kitProject(); const g = gitIn(d);
  const kit = JSON.parse(fs.readFileSync(path.join(d, '.claude', 'kit.json'), 'utf8'));
  w(d, '.claude/kit.json', JSON.stringify({ ...kit, verify: { not_code: ['evals/*/runs'] } }));
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); w(d, 'evals/ds/cases.yaml', 'a\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  verifyX(d);
  w(d, 'evals/ds/runs/2026-12-23-default.json', '{}');
  assert.equal(archiveX(d), null);
  g('add', '-A'); g('commit', '-q', '-m', 'eval runs');
  assert.equal(archiveX(d), null);
  w(d, 'evals/ds/cases.yaml', 'b\n');
  assert.match(archiveX(d), /changed since: evals\/ds\/cases\.yaml/);
});

test('quality-gates: Bad entry in the setting - ignored and named, other files still code', async () => {
  const { notCodeSetting } = await import('../../plugins/kit/scripts/verify.mjs');
  const d = kitProject(); const g = gitIn(d);
  const kit = JSON.parse(fs.readFileSync(path.join(d, '.claude', 'kit.json'), 'utf8'));
  w(d, '.claude/kit.json', JSON.stringify({ ...kit, verify: { not_code: ['../outside', '-x', ':(top)', 'a/../b', '', 7, 'evals'] } }));
  const r = notCodeSetting(d);
  assert.deepEqual(r.paths, ['evals']);
  assert.deepEqual(r.ignored.map(i => i.entry), ['../outside', '-x', ':(top)', 'a/../b', '', '7']);
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  verifyX(d);
  w(d, 'src/a.js', 'y\n');
  assert.match(archiveX(d), /changed since: src\/a\.js/);
  const cli = spawnSync(process.execPath, [path.join(hooks, '..', 'scripts', 'verify.mjs'), 'run', '--dir', d, '--change', 'add-x'], { encoding: 'utf8' });
  assert.match(cli.stdout, /verify\.not_code: ignored "\.\.\/outside" \(/);
});

test('quality-gates: Bad entry in the setting - an entry matching the whole project is refused, so a typo never turns the gate off', async () => {
  const { notCodeSetting } = await import('../../plugins/kit/scripts/verify.mjs');
  const d = kitProject();
  w(d, '.claude/kit.json', JSON.stringify({ project_type: 'none', verify: { not_code: ['*', '.', './', '**', '*/**', '**/*', './evals'] } }));
  const r = notCodeSetting(d);
  assert.deepEqual(r.paths, ['evals']);
  assert.deepEqual(r.ignored.map(i => i.why), Array(6).fill('would leave out the whole project'));
});

test("quality-gates: Project's own records after verify - a literal folder name with brackets, a kit.json with a BOM, and --json names ignored entries", () => {
  const d = kitProject(); const g = gitIn(d);
  w(d, '.claude/kit.json', '\uFEFF' + JSON.stringify({ project_type: 'none', verify: { not_code: ['app/[slug]/fixtures', '../x'] } }));
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  verifyX(d);
  w(d, 'app/[slug]/fixtures/f.json', '{}');
  assert.equal(archiveX(d), null);
  const cli = spawnSync(process.execPath, [path.join(hooks, '..', 'scripts', 'verify.mjs'), 'run', '--dir', d, '--change', 'add-x', '--json'], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(cli.stdout).ignoredNotCode.map(i => i.entry), ['../x']);
});

test('quality-gates: Verified before the code was committed', () => {
  const d = kitProject(); const g = gitIn(d);
  g('init', '-q'); g('commit', '-q', '--allow-empty', '-m', 'base');
  w(d, 'src/a.js', 'x\n'); // built, not committed
  verifyX(d);
  assert.equal(archiveX(d), null);
  g('add', '-A'); g('commit', '-q', '-m', 'code and report together');
  assert.equal(archiveX(d), null);
});

test('quality-gates: Re-run clears it', () => {
  const d = kitProject(); const g = gitIn(d);
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  verifyX(d);
  w(d, 'src/a.js', 'y\n');
  assert.match(archiveX(d), /code changed after/);
  verifyX(d);
  assert.equal(archiveX(d), null);
});

test('quality-gates: Kit project in a subfolder of a bigger repository', () => {
  const root = kitProject(false); const g = gitIn(root);
  const d = path.join(root, 'app');
  w(d, '.claude/kit.json', '{"project_type":"none"}'); w(d, 'openspec/changes/add-x/proposal.md', '# P\n'); w(d, 'package.json', '{"scripts":{}}'); w(d, 'src/a.js', 'x\n');
  g('init', '-q'); g('add', '-A'); g('commit', '-q', '-m', 'base');
  verifyX(d);
  w(root, 'other/b.js', 'b\n'); w(d, 'openspec/changes/add-x/tasks.md', '- [x] t\n');
  g('add', '-A'); g('commit', '-q', '-m', 'elsewhere');
  assert.equal(archiveX(d), null);
  w(d, 'src/a.js', 'y\n');
  assert.match(archiveX(d), /changed since: src\/a\.js/);
});

test('quality-gates: Report from before this check', () => {
  const d = kitProject(); const g = gitIn(d);
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  verifyX(d);
  const f = path.join(d, 'openspec/changes/add-x/verify.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/,"code":"[0-9a-f]+"/, ''));
  w(d, 'src/a.js', 'y\n');
  assert.equal(archiveX(d), null);
});

test('a code fingerprint that is not an object id never reaches git as an option', () => {
  const d = kitProject(); const g = gitIn(d);
  g('init', '-q'); g('add', '-A'); g('commit', '-q', '-m', 'base');
  verifyX(d);
  const f = path.join(d, 'openspec/changes/add-x/verify.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/"code":"[0-9a-f]+"/, '"code":"--output=pwned.txt"'));
  assert.equal(archiveX(d), null);
  assert.equal(fs.existsSync(path.join(d, 'pwned.txt')), false);
});

test('the fingerprint leaves the real index and the files alone', () => {
  const d = kitProject(); const g = gitIn(d);
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  w(d, 'src/a.js', 'y\n'); w(d, 'src/staged.js', 's\n'); g('add', 'src/staged.js');
  const before = spawnSync('git', ['status', '--porcelain'], { cwd: d, encoding: 'utf8' }).stdout;
  verifyX(d); archiveX(d);
  assert.equal(spawnSync('git', ['status', '--porcelain'], { cwd: d, encoding: 'utf8' }).stdout.replace(/.*openspec.*\n/g, ''), before.replace(/.*openspec.*\n/g, ''));
});

test('verify\'s own later steps and a custom knowledge folder don\'t block the archive', () => {
  const d = kitProject(); const g = gitIn(d);
  w(d, '.claude/kit.json', '{"project_type":"none","knowledge_dir":"notes"}');
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  verifyX(d);
  w(d, 'PRODUCT.md', 'p\n'); w(d, 'DESIGN.md', 'd\n'); w(d, '.impeccable/critique/r.md', 'r\n'); w(d, 'notes/roadmaps/roadmap.md', 'r\n');
  assert.equal(archiveX(d), null);
});

test('a lock file left by a killed run doesn\'t switch the check off', () => {
  const d = kitProject(); const g = gitIn(d);
  g('init', '-q'); w(d, 'src/a.js', 'x\n'); g('add', '-A'); g('commit', '-q', '-m', 'code');
  w(d, '.git/kit-code-index.lock', ''); // the 2.3.1 draft's fixed name
  verifyX(d);
  w(d, 'src/a.js', 'y\n');
  assert.match(archiveX(d), /code changed after/);
  assert.deepEqual(fs.readdirSync(path.join(d, '.git')).filter(f => f.startsWith('kit-code-index-')), []);
});

test('quality-gates: Archive by git mv is checked like mv', () => {
  const d = kitProject();
  assert.match(gate(bash('git mv openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x'), d), /has no verify report/);
  assert.match(gate(bash('git -c core.quotepath=false mv -k openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x'), d), /has no verify report/);
  assert.match(gate({ tool_name: 'PowerShell', tool_input: { command: 'git mv openspec\\changes\\add-x openspec\\changes\\archive\\2026-11-28-add-x' } }, d), /has no verify report/);
  assert.equal(gate(bash('git commit -m "mv openspec/changes/add-x openspec/changes/archive/x"'), d), null);
  runVerify({ dir: d, change: 'add-x', registry: reg, run: () => ({ status: 0, out: '' }) });
  assert.equal(gate(bash('git mv openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x'), d), null);
});

test('a gate error on an archive command is said out loud, never a silent pass (health review)', () => {
  const hook = fileURLToPath(new URL('../../plugins/kit/hooks/archive-gate.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [hook], { input: '{"tool_name":"Bash","tool_input":{"command":"openspec archive add-x"', encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(JSON.parse(r.stdout).hookSpecificOutput.additionalContext, /couldn't check this command/);
  assert.equal(spawnSync(process.execPath, [hook], { input: '{"tool_name":"Bash","tool_input":{"command":"ls"', encoding: 'utf8' }).stdout, '');
});

// smooth-worktrees D6: quoted text counts only when a program runs it as a script
test('quality-gates: Archive named in a note', () => {
  const d = kitProject();
  for (const c of [
    'node plugins/kit/scripts/loose-ends.mjs add --text "run openspec archive add-x later"',
    "node roadmap.mjs note --id M1 --text 'openspec archive add-x is next'",
  ]) assert.equal(gate(bash(c), d), null, c);
});

test('quality-gates: Search and heredoc', () => {
  const d = kitProject();
  for (const c of [
    'grep -rn "openspec archive add-x" .',
    'cat > notes.md <<EOF\nopenspec archive add-x\nEOF',
    "cat > notes.md <<'EOF'\ndon't forget: openspec archive add-x\nEOF\nls",
  ]) assert.equal(gate(bash(c), d), null, c);
  assert.equal(gate({ tool_name: 'PowerShell', tool_input: { command: "@'\nopenspec archive add-x\n'@ | Set-Content notes.md" } }, d), null);
});

test('quality-gates: Archive through a shell', () => {
  const d = kitProject();
  for (const c of [
    'bash -c "openspec archive add-x"',
    'bash <<EOF\nopenspec archive add-x\nEOF',
    'node -e "require(\'child_process\').execSync(\'openspec archive add-x\')"',
    'cat <<EOF > x.md\nhi\nEOF\nopenspec archive add-x',
  ]) assert.match(gate(bash(c), d) ?? '', /has no verify report/, c);
  assert.match(gate({ tool_name: 'PowerShell', tool_input: { command: 'pwsh -Command "openspec archive add-x"' } }, d) ?? '', /has no verify report/);
});

test('quality-gates: Archive through a shell, verify review fixes (piped heredoc, quoted <<, more runners, escaped quote)', () => {
  const d = kitProject();
  for (const c of [
    'cat <<EOF | bash\nopenspec archive add-x\nEOF',
    'git commit -m "see <<x"\nopenspec archive add-x',
    'node <<EOF\nrequire("child_process").execSync("openspec archive add-x")\nEOF',
    'python3 - <<EOF\nopenspec archive add-x\nEOF',
    '"/c/Program Files/Git/bin/bash.exe" -c "openspec archive add-x"',
    'env A=\\"x openspec archive add-x \\"',
    'npx -c "openspec archive add-x"',
  ]) assert.match(gate(bash(c), d) ?? '', /has no verify report/, c);
  assert.match(gate({ tool_name: 'PowerShell', tool_input: { command: 'powershell -NoProfile "openspec archive add-x"' } }, d) ?? '', /has no verify report/);
  for (const c of [
    'cat > notes.md <<EOF\nrun openspec archive add-x later\nEOF',
    'git commit -F - <<EOF\nnext: openspec archive add-x\nEOF',
  ]) assert.equal(gate(bash(c), d), null, c);
});
