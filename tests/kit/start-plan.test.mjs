import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { planProject, selectTools, managedBlock, lineDiff, configAction, withTasksRule, withSkillsScope, TASKS_RULE, formatPlan, projectTypes, GI_START, GI_END } from '../../plugins/kit/scripts/start-plan.mjs';
import { BLOCK_START, BLOCK_END } from '../../plugins/kit/scripts/lanes.mjs';

import { registry } from './fixtures/start-registry.mjs';
import { defaultDeps } from '../../plugins/kit/scripts/setup.mjs';
const deps = (present = []) => ({ platform: 'win32', run: cmd => (present.includes(cmd.split(' ')[1]) ? { status: 0, stdout: 'ok', stderr: '' } : { status: 1, stdout: '', stderr: '' }) });
const tmp = () => tmpDir('kit-start-');
const plan = (dir, o = {}) => planProject({ dir, registry, version: '9.9.9', today: '2026-10-01', deps: deps(o.present), ...o });
const act = (p, id) => p.actions.find(a => a.id === id);

test('empty folder: creates every Tier 2 basic and plans git + openspec init', () => {
  const p = plan(tmp());
  for (const id of ['.gitignore', 'CLAUDE.md', 'docs/project-context.md', '.claude/kit.json']) assert.equal(act(p, id).action, 'create', id);
  assert.equal(act(p, 'git').command, 'git init');
  assert.equal(act(p, 'openspec').command, 'openspec init --scope project --tools claude');
  assert.equal(act(p, 'openspec/config.yaml').action, 'after-init');
  assert.match(act(p, 'CLAUDE.md').content, /<!-- kit:routing:start -->[\s\S]*\/openspec-propose[\s\S]*<!-- kit:routing:end -->/);
  assert.match(act(p, '.gitignore').content, /^\.claude\/settings\.local\.json$/m);
  assert.match(act(p, '.gitignore').content, /^\.claude\/worktrees\/$/m); // build-safeguards 2.3
  assert.ok(p.changes > 0);
});

test('edited CLAUDE.md without a block: user text kept, block appended, diff shown', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'CLAUDE.md'), '# Mine\n\nMy rules.\n');
  const a = act(plan(d), 'CLAUDE.md');
  assert.equal(a.action, 'differs');
  assert.match(a.content, /^# Mine\n\nMy rules\.\n\n<!-- kit:routing:start -->/);
  assert.match(a.diff, /^\+ <!-- kit:routing:start -->/m);
  assert.doesNotMatch(a.diff, /^- /m);
});

test('outdated block is replaced in place, text around it untouched', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'CLAUDE.md'), `# Mine\n\n${BLOCK_START}\nold rules\n${BLOCK_END}\n\nAfter.\n`);
  const a = act(plan(d), 'CLAUDE.md');
  assert.equal(a.action, 'differs');
  assert.match(a.content, /^# Mine\n\n<!-- kit:routing:start -->/);
  assert.match(a.content, /<!-- kit:routing:end -->\n\nAfter\.\n$/);
  assert.doesNotMatch(a.content, /old rules/);
});

test('damaged marker is a conflict, never a guess', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'CLAUDE.md'), `# Mine\n${BLOCK_START}\nno end marker\n`);
  fs.writeFileSync(path.join(d, '.gitignore'), 'node_modules/\n# kit:end\n');
  const p = plan(d);
  assert.equal(act(p, 'CLAUDE.md').action, 'conflict');
  assert.match(act(p, 'CLAUDE.md').reason, /end marker missing/);
  assert.equal(act(p, '.gitignore').action, 'conflict');
  assert.equal(p.conflicts, 2);
  assert.match(formatPlan(p), /2 conflict\(s\) need you/);
});

test('existing .gitignore gets the kit block appended, its lines kept', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, '.gitignore'), 'node_modules/\n.env\n');
  const a = act(plan(d), '.gitignore');
  assert.equal(a.action, 'differs');
  assert.match(a.content, /^node_modules\/\n\.env\n\n# kit:start/);
});

test('the kit block always lists its own lines, even when the file already has them (privacy never rests on the user\'s lines)', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, '.gitignore'), 'node_modules/\n.claude/settings.local.json\n');
  const a = act(plan(d), '.gitignore');
  assert.match(a.content, /# kit:start[\s\S]*^\.claude\/settings\.local\.json$[\s\S]*# kit:end/m);
  // The user later removes their own line: the block still covers it, and a re-run changes nothing.
  fs.writeFileSync(path.join(d, '.gitignore'), a.content.replace('node_modules/\n.claude/settings.local.json\n', 'node_modules/\n'));
  assert.equal(act(plan(d), '.gitignore').action, 'same');
});

test('web-ui: global + web-ui tools applied; other types, dropped and later excluded; project tier only offered', () => {
  const { chosen, offered } = selectTools(registry, { type: 'web-ui' });
  assert.deepEqual(chosen.map(c => c.entry.name), ['ctx', 'imp']);
  assert.deepEqual(offered, ['sp', 'notion']);
  assert.match(chosen[1].why, /web-ui/);
  assert.deepEqual(projectTypes(registry), ['cli', 'web-ui']);
});

test('opt-in declined vs accepted', () => {
  const declined = plan(tmp(), { type: 'web-ui' });
  assert.ok(!declined.tools.some(x => x.name === 'sp'));
  const text = formatPlan(declined);
  assert.match(text, /Available on demand \(not installed now; added when a change needs them\):\n  sp [^\n]*\n  notion /);
  assert.doesNotMatch(text, /opt in|Optional for this project/i);
  const accepted = plan(tmp(), { type: 'web-ui', optIn: ['sp'] });
  const sp = accepted.tools.find(x => x.name === 'sp');
  assert.equal(sp.action, 'install');
  assert.equal(sp.command, 'claude plugin install sp@market --scope project --json');
  assert.equal(sp.kind, 'plugin');
});

test('interactive tool is pending with its note; present tool needs nothing', () => {
  const p = plan(tmp(), { type: 'web-ui', optIn: ['notion'], present: ['imp'] });
  const ctx = p.tools.find(x => x.name === 'ctx');
  assert.equal(ctx.action, 'pending');
  assert.match(ctx.note, /OAuth/);
  assert.equal(p.tools.find(x => x.name === 'notion').action, 'pending');
  assert.equal(p.tools.find(x => x.name === 'imp').action, 'present');
  assert.match(formatPlan(p), /YOU\s+ctx/);
});

test('openspec config: pointer added, existing block gets the pointer, one-line context is a conflict, pointer present is same', () => {
  assert.equal(configAction('schema: spec-driven\n').action, 'differs');
  assert.match(configAction('schema: spec-driven\n').content, /context: \|\n  Project context.*docs\/project-context\.md/);
  assert.equal(configAction('schema: spec-driven\ncontext: |\n  other\n').action, 'differs');
  assert.equal(configAction('schema: spec-driven\ncontext: one line\n').action, 'conflict');
  assert.equal(configAction(`schema: x\nskillsScope: project\ncontext: |\n  see docs/project-context.md\nrules:\n  tasks:\n    - "${TASKS_RULE}"\n`).action, 'same');
});

// openspec-2-migration (spec: project-starter "OpenSpec skills stay in the project")
test('project-starter: New project plans openspec init with --scope project', () => {
  assert.equal(act(plan(tmp()), 'openspec').command, 'openspec init --scope project --tools claude');
});

test('project-starter: Existing project without the key gets skillsScope: project as a CHANGE', () => {
  const a = configAction(`schema: spec-driven\ncontext: |\n  see docs/project-context.md\nrules:\n  tasks:\n    - "${TASKS_RULE}"\n`);
  assert.equal(a.action, 'differs');
  assert.match(a.content, /^schema: spec-driven\nskillsScope: project\ncontext:/);
  assert.match(a.diff, /\+ ?skillsScope: project/);
  assert.equal(configAction(`skillsScope: "project"\ncontext: |\n  see docs/project-context.md\nrules:\n  tasks:\n    - "${TASKS_RULE}"\n`).action, 'same');
});

test('project-starter: Project set to global is a conflict naming the line, nothing changed', () => {
  const a = configAction(`schema: spec-driven\nskillsScope: global\ncontext: |\n  see docs/project-context.md\nrules:\n  tasks:\n    - "${TASKS_RULE}"\n`);
  assert.equal(a.action, 'conflict');
  assert.match(a.reason, /skillsScope: project/);
  assert.equal(a.content, undefined);
});

// openspec-2-migration D12 (spec: project-starter "OpenSpec skills stay in the project")
test('project-starter: openspec/ without a config gets one created, with the pointer, the tasks rule and skillsScope', () => {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, 'openspec'));
  const c = act(plan(dir), 'openspec/config.yaml');
  assert.equal(c.action, 'create');
  assert.match(c.content, /^schema: spec-driven\nskillsScope: project\n/);
  assert.match(c.content, /docs\/project-context\.md/);
  assert.ok(c.content.includes(TASKS_RULE));
  const yml = tmp();
  fs.mkdirSync(path.join(yml, 'openspec'));
  fs.writeFileSync(path.join(yml, 'openspec', 'config.yml'), 'schema: spec-driven\n');
  // verify (code review on group 7): OpenSpec reads config.yml, so that file gets the kit's lines (no second config.yaml)
  const p = plan(yml);
  assert.equal(act(p, 'openspec/config.yaml'), undefined);
  assert.equal(act(p, 'openspec/config.yml').action, 'differs');
  assert.match(act(p, 'openspec/config.yml').content, /^schema: spec-driven\nskillsScope: project\n/);
  fs.writeFileSync(path.join(yml, 'openspec', 'config.yml'), 'schema: spec-driven\nskillsScope: global\n');
  assert.equal(act(plan(yml), 'openspec/config.yml').action, 'conflict');
});

test('skillsScope goes at the end when the config has no schema: line (verify, code review)', () => {
  assert.equal(withSkillsScope('# my comment\ncontext: |\n  x\n'), '# my comment\ncontext: |\n  x\nskillsScope: project\n');
  assert.equal(withSkillsScope("skillsScope: 'project'\n"), "skillsScope: 'project'\n");
});

// build-prereqs (spec: project-starter "OpenSpec tasks avoid manual checks")
const PTR = 'context: |\n  see docs/project-context.md\n';
const ITEM = `- "${TASKS_RULE}"`;

test('project-starter: Config without rules', () => {
  const a = configAction(`schema: spec-driven\n${PTR}`);
  assert.equal(a.action, 'differs');
  assert.equal(a.content, `schema: spec-driven\nskillsScope: project\n${PTR}\nrules:\n  tasks:\n    ${ITEM}\n`);
});

test('project-starter: Config with rules for other artifacts', () => {
  const a = configAction(`schema: spec-driven\n${PTR}rules:\n  proposal:\n    - Include a diagram\n`);
  assert.equal(a.content, `schema: spec-driven\nskillsScope: project\n${PTR}rules:\n  tasks:\n    ${ITEM}\n  proposal:\n    - Include a diagram\n`);
});

test('project-starter: Rule already there', () => {
  assert.equal(configAction(`skillsScope: project\n${PTR}rules:\n  tasks:\n    - mine\n    ${ITEM}\n`).action, 'same');
});

test('project-starter: Rules not placeable', () => {
  const a = configAction(`${PTR}rules: {}\n`);
  assert.equal(a.action, 'conflict');
  assert.ok(a.reason.includes(TASKS_RULE));
  assert.equal(configAction(`${PTR}rules:\n  tasks: []\n`).action, 'conflict');
  const both = configAction('context: one line\nrules: {}\n');
  assert.match(both.reason, /one-line context.*; rules: isn't a block/);
});

test('tasks rule joins an existing tasks list at its indent, keeps 4-space blocks, skips comments', () => {
  assert.equal(withTasksRule('rules:\n  tasks:\n  - mine\n'), `rules:\n  tasks:\n  ${ITEM}\n  - mine\n`);
  assert.equal(withTasksRule('rules:\n    # note\n    specs:\n      - x\n'), `rules:\n    tasks:\n        ${ITEM}\n    # note\n    specs:\n      - x\n`);
  assert.equal(withTasksRule('rules:\n  tasks:\n  specs: [a]\n'), `rules:\n  tasks:\n    ${ITEM}\n  specs: [a]\n`);
  assert.equal(withTasksRule('rules:\nother: 1\n'), `rules:\n  tasks:\n    ${ITEM}\nother: 1\n`);
  assert.equal(configAction(`schema: x\r\nskillsScope: project\r\n${PTR.replace(/\n/g, '\r\n')}rules:\r\n  tasks:\r\n    ${ITEM}\r\n`).action, 'same');
});

test('existing project-context doc is kept, never edited', () => {
  const d = tmp();
  fs.mkdirSync(path.join(d, 'docs'));
  fs.writeFileSync(path.join(d, 'docs/project-context.md'), 'mine');
  assert.equal(act(plan(d), 'docs/project-context.md').action, 'keep');
});

test('managedBlock and lineDiff basics', () => {
  assert.equal(managedBlock('', '<a>', '</a>', '<a>x</a>').result, '<a>x</a>\n');
  assert.equal(managedBlock('k\n<a>x</a>\n', '<a>', '</a>', '<a>x</a>').action, 'same');
  assert.equal(managedBlock('# kit:start foo\nx\n# kit:end\n', GI_START, GI_END, '# kit:start foo\nx\n# kit:end').action, 'same');
  assert.equal(lineDiff('a\nb\nc', 'a\nB\nc'), '  a\n- b\n+ B\n  c');
});

test('installed but waiting on the user (check runs, match fails) is pending, not reinstalled', () => {
  const reg = { phases: [], tools: [{ name: 'mcpx', tier: 'project', status: 'trial', scope: 'project', check: 'check mcpx', check_match: 'Connected', install: { win32: 'install mcpx' }, install_note: 'run /mcp' }] };
  const p = planProject({ dir: tmp(), registry: reg, optIn: ['mcpx'], version: '9.9.9', today: '2026-10-01', deps: { platform: 'win32', run: () => ({ status: 0, stdout: 'Status: ! Needs authentication', stderr: '' }) } });
  assert.equal(p.tools[0].action, 'pending');
  assert.equal(p.tools.filter(x => x.action === 'install').length, 0);
});

// prd-pipeline 5.1: knowledge folder

test('empty folder: plans the four knowledge subfolders and records knowledge_dir', () => {
  const p = plan(tmp());
  for (const sub of ['notes', 'prds', 'assets', 'archive']) assert.equal(act(p, `knowledge/${sub}/.gitkeep`).action, 'create', sub);
  assert.equal(JSON.parse(act(p, '.claude/kit.json').content).knowledge_dir, 'knowledge');
  assert.match(act(p, 'CLAUDE.md').content, /### Knowledge and PRDs[\s\S]*PRD: knowledge\/prds\/<slug>\.md @ <commit>/);
});

test('existing notes untouched: only missing subfolders are planned', () => {
  const d = tmp();
  fs.mkdirSync(path.join(d, 'knowledge', 'notes'), { recursive: true });
  fs.writeFileSync(path.join(d, 'knowledge', 'notes', 'a.md'), 'mine');
  const p = plan(d);
  assert.equal(act(p, 'knowledge/notes/').action, 'same');
  assert.equal(act(p, 'knowledge/notes/.gitkeep'), undefined);
  for (const sub of ['prds', 'assets', 'archive']) assert.equal(act(p, `knowledge/${sub}/.gitkeep`).action, 'create');
  assert.ok(!p.actions.some(a => a.id.startsWith('knowledge/notes/a')));
});

test('configured knowledge_dir is used for folders and the routing block', () => {
  const d = tmp();
  fs.mkdirSync(path.join(d, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(d, '.claude', 'kit.json'), JSON.stringify({ knowledge_dir: 'docs/knowledge' }));
  const p = plan(d);
  assert.equal(act(p, 'docs/knowledge/prds/.gitkeep').action, 'create');
  assert.match(act(p, 'CLAUDE.md').content, /`docs\/knowledge\/prds\/`/);
});

test('re-sync of an older routing block shows the knowledge section as a CHANGE diff', async () => {
  const { routingBlock, laneMap } = await import('../../plugins/kit/scripts/lanes.mjs');
  const d = tmp();
  fs.writeFileSync(path.join(d, 'CLAUDE.md'), `# Mine\n\n${routingBlock(laneMap(registry), { kitVersion: '9.9.9' })}\n`);
  const a = act(plan(d), 'CLAUDE.md');
  assert.equal(a.action, 'differs');
  assert.match(a.diff, /\+ ### Knowledge and PRDs/);
  assert.match(a.content, /^# Mine\n/);
});

// ---------- prd-pipeline-followups 5.1: question context ----------
import { typeOptions, offeredTools, DEFAULT_RECOMMEND } from '../../plugins/kit/scripts/start-plan.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const ctxRegistry = {
  phases: [],
  tools: [
    { name: 'pw', tier: 'project-type:web-ui', status: 'trial', scope: 'project' },
    { name: 'old', tier: 'project-type:web-ui', status: 'dropped', scope: 'project' },
    { name: 'ss', tier: 'project', status: 'trial', scope: 'project', reason: 'Heavy flow for risky changes', recommend: 'no', recommend_why: 'plain flow covers most' },
    { name: 'x', tier: 'project', status: 'trial', scope: 'project', reason: 'Something optional' },
  ],
};

test('Next.js folder recommends web-ui with its reason; empty folder recommends nothing', () => {
  const d = tmp();
  assert.deepEqual(typeOptions(ctxRegistry, d), [{ name: 'web-ui', tools: ['pw'], about: 'adds pw', recommended: false, why: null }]);
  fs.writeFileSync(path.join(d, 'next.config.ts'), '');
  const [t] = typeOptions(ctxRegistry, d);
  assert.equal(t.recommended, true);
  assert.equal(t.why, 'found next.config.ts: this is a web app');
  fs.rmSync(path.join(d, 'next.config.ts'));
  fs.writeFileSync(path.join(d, 'nextXconfigXts'), '');
  assert.equal(typeOptions(ctxRegistry, d)[0].recommended, false);
});

test('opt-in tools carry the registry recommendation, or default to no with a reason', () => {
  assert.deepEqual(offeredTools(ctxRegistry, ['ss', 'x']), [
    { name: 'ss', about: 'Heavy flow for risky changes', recommend: 'no', why: 'plain flow covers most' },
    { name: 'x', about: 'Something optional', ...DEFAULT_RECOMMEND },
  ]);
  assert.equal(DEFAULT_RECOMMEND.why, 'optional; add it later when a change needs it');
});

test('CLAUDE.md CHANGE carries about and a yes recommendation; plan lists them', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'CLAUDE.md'), '# Mine\n');
  const p = plan(d);
  const a = act(p, 'CLAUDE.md');
  assert.equal(a.action, 'differs');
  assert.match(a.about, /routing section/);
  assert.equal(a.recommend, 'yes');
  assert.ok(a.why);
  assert.equal(act(p, 'knowledge/prds/.gitkeep').recommend, 'yes');
  assert.ok(Array.isArray(p.offeredTools) && Array.isArray(p.typeOptions));
});

test('followups 5.6: an existing context block gets the pointer appended as a CHANGE', () => {
  const cfg = 'schema: spec-driven\n# comment\ncontext: |\n  Product: X\n\n  - detail\nrules:\n  proposal: []\n';
  const a = configAction(cfg);
  assert.equal(a.action, 'differs');
  assert.equal(a.content, `schema: spec-driven\nskillsScope: project\n# comment\ncontext: |\n  Product: X\n\n  - detail\n  Project context, decisions and open ideas: docs/project-context.md. Read it before any proposal.\nrules:\n  tasks:\n    - "${TASKS_RULE}"\n  proposal: []\n`);
  assert.match(a.diff, /\+   Project context, decisions and open ideas/);
  assert.equal(configAction('schema: spec-driven\ncontext: one line\n').action, 'conflict');
});

test('followups 5.5: first_use goes under Later; install notes hidden for INSTALL, shown for YOU steps', () => {
  const reg = structuredClone(registry);
  const t = reg.tools.find(x => x.tier === 'project-type:web-ui' && !x.interactive && ['adopted', 'trial'].includes(x.status));
  t.first_use = 'When you first do UI polish, run /x init once';
  t.install_note = 'INTERNAL NOTE unverified on Windows';
  const text = formatPlan(planProject({ dir: tmp(), registry: reg, type: 'web-ui', version: '9.9.9', today: '2026-10-01', deps: deps() }));
  assert.match(text, /Later \(when you first use it\):\n  \S+\s+When you first do UI polish, run \/x init once/);
  assert.doesNotMatch(text, /INTERNAL NOTE/);
});

test('install_why is shown under an install, not for a present tool', () => {
  const reg = structuredClone(registry);
  const t = reg.tools.find(x => x.tier === 'project-type:web-ui' && !x.interactive && ['adopted', 'trial'].includes(x.status));
  t.install_why = 'machine-wide CLI, idle until called';
  const text = formatPlan(planProject({ dir: tmp(), registry: reg, type: 'web-ui', version: '9.9.9', today: '2026-10-01', deps: deps() }));
  assert.ok(text.includes(`INSTALL  ${t.name}`) && text.includes('why: machine-wide CLI, idle until called'), text);
  const present = formatPlan(planProject({ dir: tmp(), registry: reg, type: 'web-ui', version: '9.9.9', today: '2026-10-01', deps: deps([t.check.split(' ')[1]]) }));
  assert.doesNotMatch(present, /why: machine-wide CLI/);
});

// kit-cross-platform 2.2: project tools use the platform's command, else `all`
test('project tool with only an all command gets it on macOS', () => {
  const reg = { phases: [], tools: [{ name: 'skx', tier: 'project', status: 'trial', scope: 'project', check: 'check skx', install: { all: 'npx -y skx install' } }] };
  const p = planProject({ dir: tmp(), registry: reg, optIn: ['skx'], version: '9.9.9', today: '2026-10-01', deps: { platform: 'darwin', run: () => ({ status: 1, stdout: '', stderr: '' }) } });
  assert.equal(p.tools[0].action, 'install');
  assert.equal(p.tools[0].command, 'npx -y skx install');
});

// kit-followups 2.2: a project tool with install: none is never installed
test('project tool with install: none is present, never installed', () => {
  const reg = { phases: [], tools: [{ name: 'ctx', tier: 'global', status: 'trial', scope: 'project', check: 'check ctx', install: 'none', install_note: 'runs through npx' }] };
  const p = planProject({ dir: tmp(), registry: reg, version: '9.9.9', today: '2026-10-01', deps: { platform: 'win32', run: () => ({ status: 1, stdout: '', stderr: '' }) } });
  assert.equal(p.tools[0].action, 'present');
});

// kit-followups 2.4: the /kit:docs line comes from the planner
test('Later lists /kit:docs until the project has knowledge/docs', () => {
  const line = /optional: when you want a browsable page of what's built \(worth it beyond a day or two of work\), run \/kit:docs, any time, also mid-project/;
  const d = tmp();
  assert.match(formatPlan(plan(d)), line);
  fs.mkdirSync(path.join(d, 'knowledge', 'docs'), { recursive: true });
  assert.doesNotMatch(formatPlan(plan(d)), /kit:docs/);
});

// roadmap-structure 4.4 (spec project-starter "Roadmap mentioned at setup"): mentioned once, never asked or created
test('Later lists /kit:roadmap until the project has a roadmap; no roadmaps folder is planned', () => {
  const d = tmp();
  const p = plan(d);
  const out = formatPlan(p);
  assert.equal(out.split('\n').filter(l => /kit:roadmap/.test(l)).length, 1);
  assert.match(out, /optional: .*goals in order, what's left and the decisions waiting.*\/kit:roadmap/);
  assert.ok(!JSON.stringify(p.actions).includes('roadmaps'));
  fs.mkdirSync(path.join(d, 'knowledge', 'roadmaps'), { recursive: true });
  fs.writeFileSync(path.join(d, 'knowledge', 'roadmaps', 'roadmap.md'), '# Roadmap\n');
  assert.doesNotMatch(formatPlan(plan(d)), /kit:roadmap/);
});

// kit-per-project 2.2 (design D1, D2; spec project-starter "Kit installed per project")
// The kit is present when this project's .claude/settings.json enables it: /kit:start only runs where the kit is loaded,
// so the settings file is the whole question (no claude CLI call). The real shell runs the registry's check.
test('the kit is a per-project tool: present when the project settings enable it, else installed --scope project', () => {
  const real = JSON.parse(fs.readFileSync(new URL('../../plugins/kit/data/toolkit.json', import.meta.url), 'utf8'));
  const run = settings => {
    const dir = tmp();
    if (settings) { fs.mkdirSync(path.join(dir, '.claude')); fs.writeFileSync(path.join(dir, '.claude', 'settings.json'), JSON.stringify(settings, null, 2)); }
    const real_ = defaultDeps();
    const noClaude = { ...real_, run: (cmd, o) => (/^claude\b/.test(cmd) ? { status: 127, stdout: '', stderr: 'claude: not here' } : real_.run(cmd, o)) };
    return planProject({ dir, registry: real, version: '9.9.9', today: '2026-10-01', deps: noClaude });
  };

  const own = run({ enabledPlugins: { 'superpowers@superpowers-marketplace': true, 'kit@ac-workbench': true } });
  assert.equal(own.tools.find(t => t.name === 'kit').action, 'present');
  assert.doesNotMatch(formatPlan(own), /uninstall kit@ac-workbench --scope user/);

  // verify C4: a local-scope install (.claude/settings.local.json) counts as the project having the kit
  const dirLocal = tmp(); fs.mkdirSync(path.join(dirLocal, '.claude')); fs.writeFileSync(path.join(dirLocal, '.claude', 'settings.local.json'), JSON.stringify({ enabledPlugins: { 'kit@ac-workbench': true } }));
  const real_ = defaultDeps();
  const local = planProject({ dir: dirLocal, registry: real, version: '9.9.9', today: '2026-10-01', deps: { ...real_, run: (c, o) => (/^claude/.test(c) ? { status: 127, stdout: '', stderr: '' } : real_.run(c, o)) } });
  assert.equal(local.tools.find(t => t.name === 'kit').action, 'present');

  for (const settings of [null, { enabledPlugins: { 'kit@ac-workbench': false } }]) {
    const moved = run(settings);
    const kit = moved.tools.find(t => t.name === 'kit');
    assert.equal(kit.action, 'install', JSON.stringify(settings));
    assert.equal(kit.command, 'claude plugin install kit@ac-workbench --scope project --json');
    assert.match(kit.why, /global tier/);
    assert.match(formatPlan(moved), /once every kit project has its own[^\n]*claude plugin uninstall kit@ac-workbench --scope user/);
  }
});

// rc-fixes (spec: project-starter "Saved type reused")
test('project-starter: Saved type reused (savedType from .claude/kit.json; none on a first setup)', async () => {
  const { savedType } = await import('../../plugins/kit/scripts/start-plan.mjs');
  assert.equal(savedType(null), undefined);
  assert.equal(savedType({ kit_version: '0.1.0' }), undefined);
  assert.equal(savedType({ project_type: 'web-ui' }), 'web-ui');
  assert.equal(savedType({ project_type: null }), 'none');
});

test('visual-check 1.4: re-sync adds the working pictures line to an older kit block, other lines kept', () => {
  const d = tmpDir('kit-start-');
  fs.writeFileSync(path.join(d, '.gitignore'), "node_modules/\n# kit:start (managed by the kit; edit outside this block)\n.claude/settings.local.json\n.claude/worktrees/\n# kit:end\n");
  const a = planProject({ dir: d, registry, version: '9.9.9', today: '2026-12-18', deps: deps() }).actions.find(x => x.id === '.gitignore');
  assert.equal(a.action, 'differs');
  assert.match(a.content, /^openspec\/changes\/\*\*\/visual\/$/m);
  assert.match(a.content, /^node_modules\/$/m);
  assert.equal(a.content.match(/^# kit:start/gm).length, 1, "block replaced, not appended");
});

test('re-sync keeps settings other skills saved in .claude/kit.json, and an unchanged stamp in another key order is "same"', () => {
  const d = tmp();
  const first = JSON.parse(act(plan(d), '.claude/kit.json').content);
  fs.mkdirSync(path.join(d, '.claude'), { recursive: true });
  const saved = { reports: 'local', close: { push_to: 'dev' }, health: { pages: 'commit', max_lines: 800 }, ...first };
  fs.writeFileSync(path.join(d, '.claude', 'kit.json'), JSON.stringify(saved, null, 2));
  const a = act(plan(d), '.claude/kit.json');
  assert.equal(a.action, 'same');
  const next = JSON.parse(act(plan(d, { version: '9.9.10' }), '.claude/kit.json').content);
  assert.deepEqual([next.reports, next.close, next.health], ['local', { push_to: 'dev' }, { pages: 'commit', max_lines: 800 }]);
  assert.equal(next.kit_version, '9.9.10');
});

test('a kit.json with a BOM is read; one that is not valid JSON is never overwritten without a yes', () => {
  const d = tmp();
  fs.mkdirSync(path.join(d, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(d, '.claude', 'kit.json'), '﻿{"knowledge_dir":"kb","reports":"local"}');
  const p = plan(d);
  assert.equal(p.knowledgeDir, 'kb');
  assert.equal(JSON.parse(act(p, '.claude/kit.json').content).reports, 'local');
  fs.writeFileSync(path.join(d, '.claude', 'kit.json'), '{"knowledge_dir":"kb",}');
  const b = act(plan(d), '.claude/kit.json');
  assert.equal(b.action, 'differs'); // asks, where "create" would write it without asking
  assert.match(b.reason, /isn't valid JSON/);
  assert.match(b.diff, /"knowledge_dir":"kb",\}/);
});
