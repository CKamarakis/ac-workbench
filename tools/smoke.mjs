// End-to-end smoke test of the kit without AI (kit-cross-platform design D5-D8; spec: kit-self-test).
// Runs the kit's scripts and hook in workflow order in a throwaway project, with the real OpenSpec CLI.
// Usage: npm run smoke   (on request only; never part of npm test)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { locate } from '../plugins/kit/scripts/locate.mjs';
import { testRoot } from './test-root.mjs';
import { fingerprint } from './smoke-check.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KIT = path.join(REPO, 'plugins', 'kit');
const FIXTURES = path.join(REPO, 'tools', 'smoke', 'fixtures');
/** The OpenSpec version the kit was last tested with: the registry's reviewed_version (kit-followups D10). */
export const testedVersion = registry => (registry?.tools ?? []).find(t => t.name === 'openspec')?.reviewed_version ?? null;
export const versionLine = (installed, tested) => `OpenSpec ${installed || '(version unknown)'}${installed && installed === tested ? '' : tested ? ` (kit tested with ${tested})` : ''}`;
export const RECORD = path.join(REPO, '.smoke-pass.json');
const CHANGE = 'smoke-change';

/**
 * Run steps in order; stop at the first failure.
 * A step: { name, run: () => ({ status, out }), expect: { code = 0, line?: RegExp, file?: string, noLine?: RegExp } }.
 * `file` is checked relative to `cwd`. Returns { ok, passed, failed: { name, cmd, expected, actual } | null }.
 */
export function runSteps(steps, { cwd = process.cwd(), log = console.log } = {}) {
  let passed = 0;
  for (const s of steps) {
    let r;
    try { r = s.run(); } catch (e) { r = { status: -1, out: String(e?.stack ?? e) }; }
    const exp = { code: 0, ...s.expect };
    const problems = [];
    if (r.status !== exp.code) problems.push(`exit ${exp.code}, got ${r.status}`);
    if (exp.line && !exp.line.test(r.out ?? '')) problems.push(`a line matching ${exp.line}`);
    if (exp.noLine && exp.noLine.test(r.out ?? '')) problems.push(`no line matching ${exp.noLine}`);
    if (exp.file && !fs.existsSync(path.join(cwd, exp.file))) problems.push(`file ${exp.file}`);
    if (problems.length) {
      const failed = { name: s.name, cmd: s.cmd ?? '(in-process step)', expected: problems.join('; '), actual: String(r.out ?? '').trim() };
      log(`FAIL ${s.name}`);
      log(`  command:  ${failed.cmd}`);
      log(`  expected: ${failed.expected}`);
      log(`  output:\n${failed.actual.split(/\r?\n/).map(l => '    ' + l).join('\n')}`);
      return { ok: false, passed, failed };
    }
    log(`ok   ${s.name}`);
    passed++;
  }
  return { ok: true, passed, failed: null };
}

const out = r => (r.stdout ?? '') + (r.stderr ?? '') + (r.error ? String(r.error) : '');

function main() {
  // The kit files as they are when the run starts, so an edit made during the run still counts as changed (L40).
  const kitFiles = fingerprint(REPO);
  const os_ = locate('openspec');
  if (!os_) {
    console.log('OpenSpec is needed for the smoke test and was not found. Install it: npm install -g @fission-ai/openspec');
    process.exit(2);
  }
  const openspecCmd = args => `"${os_.path}" ${args.join(' ')}`;

  const work = fs.mkdtempSync(path.join(testRoot(), 'kit-smoke-'));
  const home = path.join(work, 'home');
  const proj = path.join(work, 'project');
  fs.mkdirSync(path.join(home, '.config'), { recursive: true });
  fs.mkdirSync(proj);
  // Isolation (design D6): home folders point into the throwaway folder so nothing writes the user's config.
  // APPDATA stays: on Windows the npm global folder (where openspec lives) is under it, and OpenSpec keeps its
  // config in XDG_CONFIG_HOME when set (evals/trials/kit-cross-platform.md, 1.1).
  const env = {
    ...process.env, HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: path.join(home, '.config'),
    OPENSPEC_TELEMETRY: '0', DO_NOT_TRACK: '1',
    // A throwaway Claude config too: start-apply runs `claude plugin install` for the kit (kit-per-project verify C3).
    CLAUDE_CONFIG_DIR: path.join(home, '.claude'), CLAUDE_CODE_PLUGIN_CACHE_DIR: path.join(home, '.claude', 'plugins'),
  };

  const version = (spawnSync(openspecCmd(['--version']), { shell: true, encoding: 'utf8', env }).stdout ?? '').trim();
  console.log(versionLine(version, testedVersion(JSON.parse(fs.readFileSync(path.join(KIT, 'data', 'toolkit.json'), 'utf8')))));
  console.log(`project: ${proj}\n`);

  const node = (script, args, extra = {}) => ({
    cmd: `node ${script} ${args.join(' ')}`,
    run: () => { const r = spawnSync(process.execPath, [path.join(KIT, script), ...args], { cwd: proj, env: { ...env, ...extra.env }, encoding: 'utf8', input: extra.input, timeout: 300000 }); return { status: r.status, out: out(r) }; },
  });
  const openspec = args => ({
    cmd: `openspec ${args.join(' ')}`,
    run: () => { const r = spawnSync(openspecCmd(args), { cwd: proj, env, encoding: 'utf8', shell: true, timeout: 300000 }); return { status: r.status, out: out(r) }; },
  });
  const local = (cmd, fn) => ({ cmd, run: () => { fn(); return { status: 0, out: '' }; } });
  const gate = { tool_name: 'Bash', tool_input: { command: `openspec archive ${CHANGE} -y` }, cwd: proj };
  const hook = () => node('hooks/archive-gate.mjs', [], { input: JSON.stringify(gate), env: { CLAUDE_PROJECT_DIR: proj } });
  const after = event => node('hooks/after-archive.mjs', [], { input: JSON.stringify({ ...gate, hook_event_name: event, tool_use_id: `toolu_smoke${process.pid}` }), env: { CLAUDE_PROJECT_DIR: proj } });
  const change = path.join(proj, 'openspec', 'changes', CHANGE);
  const tasks = path.join(change, 'tasks.md');
  const d = ['--dir', '.'];
  const c = [...d, '--change', CHANGE];

  const steps = [
    { name: 'test project', ...local('write package.json', () => fs.writeFileSync(path.join(proj, 'package.json'), JSON.stringify({ name: 'smoke', private: true, scripts: { test: 'node -e 0' } }, null, 2))) },
    { name: 'start: plan', ...node('scripts/start-plan.mjs', [...d, '--type', 'none']), expect: { line: /claude plugin install kit@ac-workbench --scope project[\s\S]*change\(s\) to apply/ } },
    // The kit can't really install here (isolated Claude config, no marketplace): it must be reported as failed with
    // its fix, never written into the settings as if installed (kit-per-project verify C2). Exit 1 for that reason only.
    { name: 'start: apply', ...node('scripts/start-apply.mjs', [...d, '--type', 'none', '--accept', 'all', '--home', home]), expect: { code: 1, line: /^(?=[\s\S]*ran\s+openspec init)(?=[\s\S]*FAILED\s+kit:[^\n]*\n[^\n]*fix: run it yourself in the project: claude plugin install kit@ac-workbench --scope project)/, noLine: /ERROR|FAILED\s+(?!\s|kit:)/, file: '.claude/kit.json' } },
    { name: 'start: files', ...local('check files', () => { for (const f of ['CLAUDE.md', 'knowledge/notes', 'openspec/config.yaml']) if (!fs.existsSync(path.join(proj, f))) throw new Error(`missing ${f}`); }) },
    // kit-close 6.1: the after-archive close action /kit:start wrote is one OpenSpec 2.3 accepts (spec: project-starter)
    { name: 'start: close action valid', ...openspec(['lifecycle', 'actions']), expect: { line: /change\.archive\.completed[\s\S]*kit-close \(suggest\)/ } },
    { name: 'capture: note', ...node('scripts/knowledge.mjs', ['new-note', ...d, '--title', 'Sticky notes on a board', '--body', 'Users want sticky notes they can drag.', '--date', '2026-01-01']), expect: { line: /created notes\/2026-01-01-sticky-notes-on-a-board\.md/ } },
    { name: 'prd: new', ...node('scripts/knowledge.mjs', ['new-prd', ...d, '--title', 'Canvas stickies', '--sources', 'notes/2026-01-01-sticky-notes-on-a-board.md']), expect: { line: /status Draft/, file: 'knowledge/prds/canvas-stickies.md' } },
    // challenge-my-prd 4.2: a fresh PRD still holds the template's help text, reported as advice with exit 0 (spec: prd-authoring)
    { name: 'prd: gaps are advice', ...node('scripts/knowledge.mjs', ['prd-check', ...d]), expect: { line: /^ok +prds\/canvas-stickies\.md[\s\S]*^GAP prds\/canvas-stickies\.md: Problem still has the template's help text$/m } },
    { name: 'prd: ready', ...node('scripts/knowledge.mjs', ['set-field', ...d, '--file', 'prds/canvas-stickies.md', '--key', 'status', '--value', 'Ready']), expect: { line: /Draft -> Ready/ } },
    { name: 'next: propose', ...node('scripts/next.mjs', d), expect: { line: /Next: \/openspec-propose/ } },
    { name: 'openspec: new change', ...openspec(['new', 'change', CHANGE]), expect: { file: `openspec/changes/${CHANGE}/.openspec.yaml` } },
    { name: 'openspec: artifacts', ...local('copy fixtures', () => { fs.cpSync(FIXTURES, change, { recursive: true }); fs.writeFileSync(tasks, fs.readFileSync(tasks, 'utf8').replace(/- \[x\]/g, '- [ ]')); }) },
    { name: 'openspec: validate', ...openspec(['validate', CHANGE, '--strict']), expect: { line: /is valid/ } },
    { name: 'next: ready', ...node('scripts/next.mjs', d), expect: { line: /Next: \/kit:ready/ } },
    { name: 'ready: scan', ...node('scripts/ready.mjs', ['scan', ...c]), expect: { line: /prd:\s+knowledge\/prds\/canvas-stickies\.md/ } },
    { name: 'ready: web-ui', ...node('scripts/ready.mjs', ['web-ui', ...d]), expect: { line: /^not web-ui: / } },
    { name: 'ready: safeguards', ...node('scripts/ready.mjs', ['safeguards', ...c, '--reach', 'low', '--reach-why', 'one spec', '--undo', 'low', '--undo-why', 'git revert undoes it', '--safety', 'low', '--safety-why', 'nothing sensitive']), expect: { line: /recommended: scenario-to-test check/, file: `openspec/changes/${CHANGE}/design.md` } },
    { name: 'decisions: add', ...node('scripts/decisions.mjs', ['add', ...c, '--kind', 'gap', '--text', 'What if the board is empty?', '--from', 'openspec/changes/smoke-change/specs/board/spec.md', '--options', 'Show a hint|Later', '--recommended', 'Show a hint']), expect: { line: /added D1/ } },
    { name: 'decisions: later', ...node('scripts/decisions.mjs', ['later', ...c, '--id', 'D1']), expect: { line: /later D1/ } },
    { name: 'decisions: ready-done', ...node('scripts/decisions.mjs', ['ready-done', ...c]), expect: { line: /readiness recorded/ } },
    { name: 'next: apply', ...node('scripts/next.mjs', d), expect: { line: /Next: \/openspec-apply-change/ } },
    // visual-check 4.1: no question outside web-ui projects (spec: visual-check "Not a web-ui project")
    { name: 'visual: offer (not web-ui)', ...node('scripts/visual.mjs', ['offer', ...c]), expect: { line: /^no: not a web-ui project/ } },
    // design-system 4.1: the facts side of /kit:design-system, reuse first and the design check (spec: design-system)
    { name: 'design-system: status (not web-ui)', ...node('scripts/design-system.mjs', ['status', ...d]), expect: { line: /^web-ui: no / } },
    { name: 'design-system: two pickers', ...local('write components and DESIGN.md', () => {
      const w = (rel, t) => { fs.mkdirSync(path.dirname(path.join(proj, rel)), { recursive: true }); fs.writeFileSync(path.join(proj, rel), t); };
      w('src/components/board/tone-picker.tsx', 'export function TonePicker({ value, onPick, label }: any) { return null; }\n');
      w('src/components/notes/color-grid.tsx', 'export function ColorGrid({ value, onPick, label, columns }: any) { return null; }\n');
      w('DESIGN.md', '---\nname: Smoke\n---\n\n## Components\n\n### Color choice\nPick a colour. `@src/components/notes/color-grid.tsx`\n\n### Buttons\nMain actions. `@src/components/ui/button.tsx`\n');
    }) },
    { name: 'design-system: components', ...node('scripts/design-system.mjs', ['components', ...d]), expect: { line: /^ColorGrid {2}src\/components\/notes\/color-grid\.tsx {2}props: value, onPick, label, columns$/m } },
    { name: 'design-system: shortlist', ...node('scripts/design-system.mjs', ['shortlist', ...d]), expect: { line: /^1 candidate group\(s\) from 2 components[\s\S]*shared props: label, onPick, value/ } },
    { name: 'design-system: check', ...node('scripts/design-system.mjs', ['check', ...d]), expect: { line: /stale: Buttons: src\/components\/ui\/button\.tsx/ } },
    { name: 'design-system: reuse', ...node('scripts/design-system.mjs', ['reuse', ...c, '--declined']), expect: { line: /^first run declined, written to openspec\/changes\/smoke-change\/design\.md/ } },
    { name: 'design-system: reuse-state', ...node('scripts/design-system.mjs', ['reuse-state', ...c]), expect: { line: /^first run declined for this change/ } },
    // change-reports 6.1: facts, keep and the reports-only page while the project has no living docs (spec: change-reports)
    { name: 'report: facts (not verified)', ...node('scripts/report.mjs', ['facts', ...c]), expect: { line: /verify: missing -> no report until \/kit:verify passes/ } },
    { name: 'report: draft', ...local('write report-draft.md', () => fs.writeFileSync(path.join(proj, 'report-draft.md'), `---\nchange: ${CHANGE}\ndate: 2026-01-02\nmode: short\ncategories: Feature, Added\n---\n# Sticky notes on the board\n\n## What\nSticky notes you can drag.\n\n## Why\nUsers asked for them.\n\n## You should know\n- An empty board shows a hint.\n\n## Still open\nNothing.\n\n## How it was checked\nnpm test.\n\n## Capabilities\n- board\n`)) },
    { name: 'report: keep refused before verify', ...node('scripts/report.mjs', ['keep', ...c, '--file', 'report-draft.md']), expect: { code: 1, line: /isn't verified yet \(verify: missing\): run \/kit:verify first/ } },
    { name: 'build: tasks done', ...local('tick tasks', () => fs.writeFileSync(tasks, fs.readFileSync(tasks, 'utf8').replace(/- \[ \]/g, '- [x]'))) },
    { name: 'next: verify', ...node('scripts/next.mjs', d), expect: { line: /Next: \/kit:verify/ } },
    { name: 'gate: denies before verify', ...hook(), expect: { line: /"permissionDecision":"deny"/ } },
    { name: 'verify: run', ...node('scripts/verify.mjs', ['run', ...c]), expect: { line: /PASS/, file: `openspec/changes/${CHANGE}/verify.md` } },
    { name: 'verify: scenarios', ...node('scripts/verify.mjs', ['scenarios', ...c]), expect: { line: /^\s+(named|missing|recorded|by-hand)\s+\S+: / } },
    { name: 'tool review reminder: silent here', ...node('hooks/tool-review-reminder.mjs', [], { input: '{}', env: { CLAUDE_PROJECT_DIR: proj } }), expect: { noLine: /Tool review due/ } },
    { name: 'verify: security review', ...node('scripts/verify.mjs', ['reviewed', ...c, '--source', 'security', '--how', 'skipped', '--note', 'smoke test']), expect: { line: /security: skipped/ } },
    { name: 'verify: code review', ...node('scripts/verify.mjs', ['reviewed', ...c, '--source', 'code', '--how', 'skipped', '--note', 'smoke test']), expect: { line: /code: skipped/ } },
    { name: 'verify: status', ...node('scripts/verify.mjs', ['status', ...c]), expect: { line: /smoke-change: pass/ } },
    { name: 'report: facts (verified)', ...node('scripts/report.mjs', ['facts', ...c]), expect: { line: /verify: pass$/m, noLine: /no report until/ } },
    { name: 'report: first keep is local by default', ...node('scripts/report.mjs', ['keep', ...c, '--file', 'report-draft.md']), expect: { line: /^(?=[\s\S]*kept local by default.*reports --set commit)(?=[\s\S]*wrote openspec\/changes\/smoke-change\/report\.md)/ } },
    { name: 'report: switch to commit', ...node('scripts/report.mjs', ['reports', ...d, '--set', 'commit']), expect: { line: /saved "reports": "commit"/ } },
    { name: 'report: build (no docs)', ...node('scripts/report.mjs', ['build', ...d]), expect: { line: /wrote knowledge\/reports\/index\.html: 1 report/, file: 'knowledge/reports/index.html' } },
    { name: 'report: no docs folder made', ...local('check knowledge/docs', () => { if (fs.existsSync(path.join(proj, 'knowledge', 'docs'))) throw new Error('knowledge/docs was created'); }) },
    { name: 'docs: page with an open decision', ...local('mkdir knowledge/docs', () => fs.mkdirSync(path.join(proj, 'knowledge', 'docs'), { recursive: true })) },
    { name: 'docs: build (active change)', ...node('scripts/docs.mjs', ['build', ...d]), expect: { line: /^(?=[\s\S]*1 undecided, 1 report)(?=[\s\S]*removed knowledge\/reports\/index\.html)/, file: 'knowledge/docs/index.html' } },
    { name: 'gate: allows after verify', ...hook(), expect: { line: /decision still open/, noLine: /"deny"/ } },
    // offer-close-after-archive 3.2: the question to close comes once the archive is done, and next offers close first
    { name: 'after archive: silent before', ...after('PreToolUse'), expect: { noLine: /kit:close/ } },
    { name: 'openspec: archive', ...openspec(['archive', CHANGE, '-y']), expect: { line: /archived as/, file: 'openspec/specs/canvas/stickies/spec.md' } },
    { name: 'after archive: asks to close', ...after('PostToolUse'), expect: { line: /is archived now[\s\S]*\/kit:close smoke-change/ } },
    { name: 'archive: flat spec', ...local('check flat spec', () => { if (!fs.existsSync(path.join(proj, 'openspec/specs/board/spec.md'))) throw new Error('missing openspec/specs/board/spec.md'); }) },
    // visual-check 4.1: working pictures in the archived change, the results page, git-ignored, and one kept at close
    { name: 'visual: pictures', ...local('write visual/', () => { const a = path.join(proj, 'openspec', 'changes', 'archive'); const v = path.join(a, fs.readdirSync(a).find(n => n.endsWith(`-${CHANGE}`)), 'visual'); fs.mkdirSync(v, { recursive: true }); fs.writeFileSync(path.join(v, 'manifest.json'), JSON.stringify({ screens: [{ name: 'Board', caption: 'The board with two notes', desktop: 'board-desktop.jpg', phone: 'board-phone.jpg' }], fixes: ['Notes no longer overlap on phone'] })); for (const f of ['board-desktop.jpg', 'board-phone.jpg']) fs.writeFileSync(path.join(v, f), 'jpg'); }) },
    { name: 'visual: page', ...node('scripts/visual.mjs', ['page', ...c]), expect: { line: /visual[\\/]index\.html$/m } },
    { name: 'visual: ignored', ...local('git status shows no visual/', () => { const r = spawnSync('git', ['status', '--porcelain', '-uall'], { cwd: proj, encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); if (/\/visual\//.test(r.stdout)) throw new Error(`working pictures not ignored:\n${r.stdout}`); }) },
    { name: 'visual: close offers them', ...node('scripts/close.mjs', ['facts', ...c]), expect: { line: /pictures: 2 final picture\(s\), ask which to keep/ } },
    { name: 'visual: keep one', ...node('scripts/visual.mjs', ['keep', ...c, '--pick', 'board-phone.jpg']), expect: { line: /kept 1: openspec\/changes\/archive\/\d{4}-\d{2}-\d{2}-smoke-change\/pictures\/board-phone\.jpg/ } },
    // kit-close 6.1: close facts on the archived change (spec: change-close); no remote here, so nothing to push
    { name: 'close: facts', ...node('scripts/close.mjs', ['facts', ...c]), expect: { line: /^(?=[\s\S]*change: smoke-change \(\d{4}-\d{2}-\d{2}-smoke-change\))(?=[\s\S]*verify: pass)(?=[\s\S]*push: none \(no remote\))(?=[\s\S]*left: commit)/ } },
    { name: 'report: moved with the archive', ...node('scripts/report.mjs', ['facts', ...c]), expect: { line: /^(?=[\s\S]*\(archived )(?=[\s\S]*report\.md: openspec\/changes\/archive\/\d{4}-\d{2}-\d{2}-smoke-change\/report\.md)/ } },
    { name: 'next: close first', ...node('scripts/next.mjs', d), expect: { line: /^Next: \/kit:close smoke-change[\s\S]*Left: commit its files\.[\s\S]*after: Nothing open/ } },
    { name: 'status: not closed', ...node('scripts/status.mjs', d), expect: { line: /Not closed: smoke-change is archived but not closed yet/ } },
    { name: 'close: not now', ...node('scripts/close.mjs', ['not-now', ...c]), expect: { line: /won't ask about closing smoke-change again/ } },
    { name: 'next: a line after a no', ...node('scripts/next.mjs', d), expect: { line: /^Next: \/kit:status[\s\S]*close: smoke-change is archived but not closed yet/ } },
    { name: 'close: commit', ...local('git commit', () => { for (const a of [['add', '-A'], ['-c', 'user.name=smoke', '-c', 'user.email=smoke@example.invalid', 'commit', '-q', '-m', 'Close smoke-change']]) { const r = spawnSync('git', a, { cwd: proj, env, encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr || r.stdout); } }) },
    { name: 'next: status', ...node('scripts/next.mjs', d), expect: { line: /Next: \/kit:status/, noLine: /isn't closed yet|not closed yet/ } },
    { name: 'status: closed', ...node('scripts/status.mjs', d), expect: { noLine: /Not closed/ } },
    { name: 'status: report', ...node('scripts/status.mjs', d), expect: { line: /Built {5}2 capabilities/ } },
    { name: 'loose-ends: add', ...node('scripts/loose-ends.mjs', ['add', ...d, '--text', 'Check the board on a phone', '--kind', 'check', '--origin', 'verify', '--important']), expect: { line: /added L1 \[check\] Check the board on a phone \(important\)/, file: 'knowledge/loose-ends' } },
    { name: 'loose-ends: list', ...node('scripts/loose-ends.mjs', ['list', ...d]), expect: { line: /! L1 \[check\] Check the board on a phone/ } },
    { name: 'status: loose ends', ...node('scripts/status.mjs', d), expect: { line: /Check the board on a phone \| check \| important/ } },
    { name: 'next: archived decision', ...node('scripts/next.mjs', d), expect: { line: /1 decision still open in archived changes \(smoke-change\)/ } },
    { name: 'explore: record file', ...local('write explore.json', () => fs.writeFileSync(path.join(proj, 'explore.json'), JSON.stringify({ title: 'Board on a phone', sources: ['notes/2026-01-01-sticky-notes-on-a-board.md'], decisions: ['pinch to zoom'] }))) },
    { name: 'explore: save', ...node('scripts/explore.mjs', ['save', ...d, '--slug', 'board-phone', '--file', 'explore.json']), expect: { line: /explore\/board-phone\.md: ready-for-prd; 1 decision/, file: 'knowledge/explore/board-phone.md' } },
    { name: 'next: prd from explore', ...node('scripts/next.mjs', d), expect: { line: /Next: \/kit:prd/ } },
    { name: 'docs: build', ...node('scripts/docs.mjs', ['build', ...d]), expect: { line: /2 specs, 2 requirements, .*1 undecided/ } },
    { name: 'decisions: decide after archive', ...node('scripts/decisions.mjs', ['decide', ...c, '--id', 'D1', '--answer', 'Show a hint']), expect: { line: /decided D1/ } },
    { name: 'docs: build (decided)', ...node('scripts/docs.mjs', ['build', ...d]), expect: { line: /0 undecided/ } },
    { name: 'docs: scan', ...node('scripts/docs.mjs', ['scan', ...d]), expect: { line: /page: up to date/ } },
    // docs-page-pictures 1.3: the picture kept above shows on the feature page, linked, not embedded (spec: living-docs "Pictures per feature")
    { name: 'docs: kept picture shown', ...local('check How it looks', () => { const html = fs.readFileSync(path.join(proj, 'knowledge', 'docs', 'index.html'), 'utf8'); if (!/How it looks[\s\S]*<img src="\.\.\/\.\.\/openspec\/changes\/archive\/\d{4}-\d{2}-\d{2}-smoke-change\/pictures\/board-phone\.jpg"/.test(html)) throw new Error('kept picture not on the docs page'); }) },
    { name: 'report: build (Reports tab)', ...node('scripts/report.mjs', ['build', ...d]), expect: { line: /wrote knowledge\/docs\/index\.html: .*1 report$/m } },
    { name: 'report: on the docs page', ...local('check the Reports tab', () => { const html = fs.readFileSync(path.join(proj, 'knowledge', 'docs', 'index.html'), 'utf8'); if (!/data-report="\d{4}-\d{2}-\d{2}-smoke-change"/.test(html) || !html.includes('data-tab="reports"')) throw new Error('report not in the Reports tab'); }) },
    { name: 'harness: scan', ...node('scripts/harness.mjs', ['scan', ...d]), expect: { line: /routing block: current/ } },
    // project-health-check 4.4: the measured part and the page, end to end, without running tests or the AI review (spec: project-health)
    { name: 'health: measure', ...node('scripts/health.mjs', ['measure', ...d, '--no-run']), expect: { line: /Verify reports: 1 of 1 archived changes have a passing report/ } },
    { name: 'health: measure file', ...local('write health-measure.json', () => { const r = spawnSync(process.execPath, [path.join(KIT, 'scripts', 'health.mjs'), 'measure', ...d, '--no-run', '--json'], { cwd: proj, encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); fs.writeFileSync(path.join(proj, 'health-measure.json'), r.stdout); fs.writeFileSync(path.join(proj, 'health-review.json'), '{"skipped":true,"reason":"smoke test"}'); }) },
    { name: 'health: review plan', ...node('scripts/health.mjs', ['review-plan', ...d, '--measure', 'health-measure.json']), expect: { line: /AI review: 1 agent\(s\), about [\d,]+ to [\d,]+ tokens/ } },
    { name: 'health: page (local by default)', ...node('scripts/health.mjs', ['page', ...d, '--measure', 'health-measure.json', '--review', 'health-review.json']), expect: { line: /^(?=[\s\S]*wrote knowledge\/health\/\d{4}-\d{2}-\d{2}\.md \(first check\))(?=[\s\S]*kept local)/ } },
    // roadmap-structure 5.1: the optional roadmap, end to end (spec: roadmap)
    { name: 'roadmap: none yet', ...node('scripts/roadmap.mjs', ['check', ...d]), expect: { line: /No roadmap here \(optional\)/ } },
    { name: 'roadmap: new', ...node('scripts/roadmap.mjs', ['new', ...d]), expect: { line: /created roadmaps\//, file: 'knowledge/roadmaps/roadmap.md' } },
    { name: 'roadmap: add', ...node('scripts/roadmap.mjs', ['add', ...d, '--title', 'Canvas stickies', '--goal', 'Sticky notes on the board.', '--notes', 'notes/2026-01-01-sticky-notes-on-a-board.md']), expect: { line: /added M1/, file: 'knowledge/roadmaps/milestones/m1-canvas-stickies.md' } },
    { name: 'roadmap: task', ...node('scripts/roadmap.mjs', ['task', ...d, '--id', 'M1', '--text', 'Drag and drop']), expect: { line: /M1: added T1/ } },
    { name: 'roadmap: start', ...node('scripts/roadmap.mjs', ['status', ...d, '--id', 'M1', '--to', 'active']), expect: { line: /M1: planned -> active/, noLine: /BROKEN/ } },
    { name: 'roadmap: tick', ...node('scripts/roadmap.mjs', ['tick', ...d, '--id', 'M1', '--task', 'T1']), expect: { line: /T1 ticked/ } },
    { name: 'roadmap: check', ...node('scripts/roadmap.mjs', ['check', ...d]), expect: { line: /in good condition/ } },
    { name: 'roadmap: report', ...node('scripts/roadmap.mjs', ['report', ...d]), expect: { line: /M1 · Canvas stickies · active · 1 of 1 done/ } },
  ];

  const r = runSteps(steps, { cwd: proj });
  if (!r.ok) {
    console.log(`\nsmoke test FAILED at step ${r.passed + 1} of ${steps.length}. Project kept for inspection: ${proj}`);
    process.exit(1);
  }
  fs.rmSync(work, { recursive: true, force: true });
  const commit = (spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).stdout ?? '').trim();
  fs.writeFileSync(RECORD, JSON.stringify({ commit, date: new Date().toISOString().slice(0, 10), platform: process.platform, openspec: version, files: kitFiles }, null, 2) + '\n');
  console.log(`\nsmoke test passed: ${steps.length} steps (${process.platform}, OpenSpec ${version}). Recorded in .smoke-pass.json`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
