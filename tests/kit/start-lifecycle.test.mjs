// kit-close D2 (spec: project-starter "Close starts after an archive", "Existing lifecycle actions kept").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { planProject, configAction, withCloseAction, CLOSE_ACTION, CLOSE_TRIGGER } from '../../plugins/kit/scripts/start-plan.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const openspec = { name: 'openspec', tier: 'global', status: 'adopted', scope: 'machine', check: 'openspec --version', install: { all: 'npm install -g @fission-ai/openspec' }, reviewed_version: '2.3.0', phases: ['build'], skills: { build: '/openspec-apply-change' } };
const registry = { lanes: [], project_types: { none: {} }, tools: [openspec] };
const deps = cli => ({ platform: 'win32', run: cmd => (cmd === 'openspec --version' ? { status: 0, stdout: `${cli}\n`, stderr: '' } : cmd.startsWith('openspec update --dry-run') ? { status: 0, stdout: '{"changes":[],"notes":[],"failures":[]}', stderr: '' } : { status: 0, stdout: 'ok', stderr: '' }) });
const plan = (dir, cli) => planProject({ dir, registry, type: 'none', version: '9.9.9', today: '2026-12-06', deps: deps(cli) });
const cfgAct = p => p.actions.find(a => a.id === 'openspec/config.yaml');
// The config a 2.2 re-sync leaves: context pointer, tasks rule, skillsScope.
const BASE = configAction('schema: spec-driven\n').content;
function existing(cfg) {
  const d = tmpDir('kit-lifecycle-');
  fs.mkdirSync(path.join(d, '.git'));
  fs.mkdirSync(path.join(d, 'openspec'));
  fs.writeFileSync(path.join(d, 'openspec', 'config.yaml'), cfg);
  return d;
}
const block = ['lifecycle:', '  actions:', ...CLOSE_ACTION, '  triggers:', ...CLOSE_TRIGGER].join('\n');

test('project-starter: New project on OpenSpec 2.3 - the config gets the kit close action and its trigger', () => {
  const p = plan(tmpDir('kit-lifecycle-new-'), '2.3.0');
  const a = cfgAct(p);
  assert.equal(a.action, 'after-init');
  assert.equal(a.lifecycle, true);
  assert.match(a.reason, /after-archive close action/);
  // What start-apply writes after `openspec init`:
  const c = configAction('schema: spec-driven\n', { lifecycle: a.lifecycle });
  assert.ok(c.content.includes(block), c.content);
  assert.match(c.content, /on: change\.archive\.completed\n\s+action: kit-close\n\s+mode: suggest/);
});

test('project-starter: an existing project on OpenSpec 2.3 sees the lifecycle block in the config diff', () => {
  const p = plan(existing(BASE), '2.3.0');
  const a = cfgAct(p);
  assert.equal(a.action, 'differs');
  assert.ok(a.content.includes(block));
  assert.match(a.diff.map?.(l => l).join('\n') ?? String(a.diff), /kit-close/);
});

test('project-starter: OpenSpec 2.2 - no lifecycle block, the rest unchanged', () => {
  const p = plan(existing(BASE), '2.2.0');
  const a = cfgAct(p);
  assert.equal(a.action, 'same');
  assert.ok(!/lifecycle/.test(a.content ?? ''));
});

test('project-starter: User has their own action - kit-close is added, start-issue and its trigger stay', () => {
  const own = BASE + '\nlifecycle:\n  actions:\n    start-issue:\n      instructions: |\n        Move the linked issue to In Progress.\n  triggers:\n    - on: change.apply.before\n      action: start-issue\n      mode: auto\n';
  const out = withCloseAction(own);
  assert.equal(typeof out, 'string');
  assert.match(out, /    start-issue:\n      instructions: \|\n        Move the linked issue to In Progress\.\n    kit-close:/);
  assert.match(out, /      action: start-issue\n      mode: auto\n    - on: change\.archive\.completed\n      action: kit-close\n      mode: suggest/);
  assert.equal((out.match(/^lifecycle:/gm) ?? []).length, 1);
});

test('project-starter: triggers before actions - both inserts land in their own section', () => {
  const own = 'schema: spec-driven\nlifecycle:\n  triggers:\n    - on: change.apply.before\n      action: start-issue\n      mode: auto\n  actions:\n    start-issue:\n      instructions: Move it.\n';
  const out = withCloseAction(own);
  assert.match(out, /mode: auto\n    - on: change\.archive\.completed\n      action: kit-close\n      mode: suggest\n  actions:\n    start-issue:\n      instructions: Move it\.\n    kit-close:/);
});

test('project-starter: Re-sync with the action already there - the config is unchanged', () => {
  const cfg = `${BASE}\n${block}\n`;
  assert.equal(withCloseAction(cfg), cfg);
  const p = plan(existing(cfg), '2.3.0');
  assert.equal(cfgAct(p).action, 'same');
});

test('project-starter: a different kit-close or a flow-style lifecycle is a conflict, never rewritten', () => {
  const other = `${BASE}\nlifecycle:\n  actions:\n    kit-close:\n      instructions: Do something else.\n  triggers:\n    - on: change.archive.completed\n      action: kit-close\n      mode: auto\n`;
  assert.match(withCloseAction(other).conflict, /different kit-close action/);
  assert.ok(withCloseAction(`${BASE}lifecycle: {}\n`).conflict);
  const p = plan(existing(other), '2.3.0');
  assert.equal(cfgAct(p).action, 'conflict');
  assert.match(cfgAct(p).reason, /kit-close/);
});

test('project-starter: 4-space keys or a same-indent triggers list is a conflict, the user\'s actions untouched', () => {
  const four = `${BASE}\nlifecycle:\n    actions:\n        start-issue:\n            instructions: Move it.\n    triggers:\n        - on: change.apply.before\n          action: start-issue\n`;
  assert.ok(withCloseAction(four).conflict);
  const flat = `${BASE}\nlifecycle:\n  actions:\n    start-issue:\n      instructions: Move it.\n  triggers:\n  - on: change.apply.before\n    action: start-issue\n`;
  assert.ok(withCloseAction(flat).conflict);
});

test('project-starter: a lifecycle block the kit can\'t extend still lets the other config fixes through', () => {
  const r = configAction('schema: spec-driven\nlifecycle: {}\n', { lifecycle: true });
  assert.equal(r.action, 'differs');
  assert.match(r.content, /docs\/project-context\.md/);
  assert.ok(!/kit-close/.test(r.content));
  assert.match(r.reason, /^by hand: add the kit's close action/);
});
