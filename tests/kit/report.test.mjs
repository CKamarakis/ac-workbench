import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { findChange, facts, keep } from '../../plugins/kit/scripts/report.mjs';
import { parseReport } from '../../plugins/kit/scripts/report-format.mjs';
import { runVerify, addFinding, addOverride, resolveFinding } from '../../plugins/kit/scripts/verify.mjs';
import { addDecision, decide } from '../../plugins/kit/scripts/decisions.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
const reg = { project_types: { none: { tests: [{ script: 'test', required: true }], missing_required: 'advisory', advisory: [] } } };
const pass = () => ({ status: 0, out: '' });
const REQ = n => `### Requirement: ${n}\nThe app SHALL ${n}.\n\n#### Scenario: s ${n}\n- **WHEN** a\n- **THEN** b\n`;

function project() {
  const d = tmpDir('kit-report-');
  w(d, 'package.json', '{"scripts":{"test":"node -e 0"}}');
  return d;
}
function change(d, rel, { specs = {}, files = ['proposal.md', 'design.md', 'tasks.md'], meta = 'schema: spec-driven\n' } = {}) {
  for (const f of files) w(d, `${rel}/${f}`, f === 'tasks.md' ? '# Tasks\n- [x] 1.1 a\n- [ ] 1.2 b\n' : `# ${f}\n`);
  w(d, `${rel}/.openspec.yaml`, meta);
  for (const [cap, text] of Object.entries(specs)) w(d, `${rel}/specs/${cap}/spec.md`, text);
}
const draft = (d, body, front = {}) => {
  const f = { change: 'a-api', date: '2026-11-30', mode: 'short', categories: 'Feature, Added', ...front };
  const text = `---\n${Object.entries(f).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n# Report: ${f.change}\n\n${body ?? '## What\nAn API.\n'}`;
  w(d, 'draft.md', text);
  return 'draft.md';
};

// 1.1 finding the change
test('finds an active change, and an archived one by bare or dated name', () => {
  const d = project();
  change(d, 'openspec/changes/a-api');
  change(d, 'openspec/changes/archive/2026-10-05-b-ui');
  assert.equal(findChange(d, 'a-api').archived, false);
  const b = findChange(d, 'b-ui');
  assert.deepEqual([b.archived, b.folder, b.date, b.change], [true, '2026-10-05-b-ui', '2026-10-05', 'b-ui']);
  assert.equal(findChange(d, '2026-10-05-b-ui').folder, '2026-10-05-b-ui');
});

test('a missing change and an ambiguous name are errors', () => {
  const d = project();
  change(d, 'openspec/changes/archive/2026-10-05-b-ui');
  change(d, 'openspec/changes/archive/2026-11-01-b-ui');
  assert.throws(() => findChange(d, 'nope'), /change not found: nope/);
  assert.throws(() => findChange(d, 'b-ui'), /more than one change matches "b-ui".*Name it with its date/);
  assert.equal(findChange(d, '2026-11-01-b-ui').date, '2026-11-01');
  assert.throws(() => findChange(d, '../x'), /kebab-case/);
});

// 1.2 counts (spec: change-reports "Facts collected without the AI")
test('Counts from the delta specs: 6 ADDED and 7 MODIFIED across 9 capabilities', () => {
  const d = project();
  const caps = Array.from({ length: 9 }, (_, i) => `cap-${i + 1}`);
  const specs = {};
  caps.forEach((c, i) => {
    const added = i < 6 ? `## ADDED Requirements\n\n${REQ(`add ${i}`)}\n` : '';
    const modified = i < 7 ? `## MODIFIED Requirements\n\n${REQ(`mod ${i}`)}\n` : '';
    specs[c] = `# Spec Delta\n\n${added}${modified}${!added && !modified ? `## REMOVED Requirements\n\n### Requirement: old ${i}\n**Reason**: gone\n` : ''}`;
  });
  specs['cap-9'] += '\n## RENAMED Requirements\n\n- FROM: `### Requirement: Old`\n- TO: `### Requirement: New`\n';
  change(d, 'openspec/changes/a-api', { specs });
  const f = facts({ dir: d, change: 'a-api' });
  assert.deepEqual(f.capabilities, caps);
  assert.deepEqual(f.counts, { added: 6, changed: 7, removed: 2, renamed: 1 });
  assert.deepEqual(f.counted, ['Added', 'Changed', 'Removed', 'Renamed']);
});

test('Change with no delta specs (skip_specs: true): no capabilities and no counts', () => {
  const d = project();
  change(d, 'openspec/changes/a-api', { meta: 'schema: spec-driven\nskip_specs: true\n' });
  const f = facts({ dir: d, change: 'a-api' });
  assert.equal(f.skipSpecs, true);
  assert.deepEqual(f.capabilities, []);
  assert.equal(f.counts, null);
  assert.deepEqual(f.counted, []);
});

// 1.3 verify, findings, decisions, commits, missing sources
test('verify result, findings with their outcome, and decisions are read from the change', () => {
  const d = project();
  change(d, 'openspec/changes/a-api');
  runVerify({ dir: d, change: 'a-api', registry: reg, run: pass });
  addFinding({ dir: d, change: 'a-api', source: 'code', severity: 'low', text: 'a nit' });
  addFinding({ dir: d, change: 'a-api', source: 'security', severity: 'high', text: 'a hole' });
  addFinding({ dir: d, change: 'a-api', source: 'spec', text: 'a gap' });
  resolveFinding({ dir: d, change: 'a-api', item: 'V1', note: 'fixed in abc' });
  addOverride({ dir: d, change: 'a-api', item: 'S1', reason: 'accepted' });
  addDecision({ dir: d, change: 'a-api', kind: 'gap', text: 'Dry run first?', from: 'design.md' });
  decide({ dir: d, change: 'a-api', id: 'D1', answer: 'Yes, dry run' });
  const f = facts({ dir: d, change: 'a-api' });
  assert.equal(f.verify.result, 'overridden');
  assert.equal(f.reportable, true);
  const by = Object.fromEntries(f.verify.findings.map(x => [x.id, x.outcome]));
  assert.deepEqual(by, { C1: 'open', S1: 'overridden', V1: 'resolved: fixed in abc' });
  assert.deepEqual(f.decisions.map(x => [x.id, x.status, x.answer]), [['D1', 'decided', 'Yes, dry run']]);
  assert.deepEqual(f.missing, []);
  assert.deepEqual(f.tasks, { done: 1, total: 2 });
});

test('Not verified yet and Verify failed: an active change is not reportable', () => {
  const d = project();
  change(d, 'openspec/changes/a-api');
  let f = facts({ dir: d, change: 'a-api' });
  assert.equal(f.verify.result, 'missing');
  assert.equal(f.reportable, false);
  assert.ok(f.missing.includes('verify.md'));
  runVerify({ dir: d, change: 'a-api', registry: reg, run: () => ({ status: 1, out: 'boom' }) });
  f = facts({ dir: d, change: 'a-api' });
  assert.equal(f.verify.result, 'fail');
  assert.equal(f.reportable, false);
});

test('Archived change without a verify report is reportable and lists verify.md as missing', () => {
  const d = project();
  change(d, 'openspec/changes/archive/2026-11-06-verify-test-timeout');
  const f = facts({ dir: d, change: 'verify-test-timeout' });
  assert.equal(f.reportable, true);
  assert.ok(f.missing.includes('verify.md'));
});

test('Older change without decisions: decisions are null and decisions.md is a missing source', () => {
  const d = project();
  change(d, 'openspec/changes/archive/2026-11-06-verify-test-timeout');
  const f = facts({ dir: d, change: 'verify-test-timeout' });
  assert.equal(f.decisions, null);
  assert.deepEqual(f.missing, ['decisions.md', 'verify.md']);
});

test('the same files give the same facts twice, and commits come from both folder paths', () => {
  const d = project();
  const git = (...a) => spawnSync('git', a, { cwd: d, encoding: 'utf8' });
  git('init', '-q'); git('config', 'user.email', 't@t'); git('config', 'user.name', 't'); git('config', 'commit.gpgsign', 'false');
  change(d, 'openspec/changes/a-api', { specs: { api: `## ADDED Requirements\n\n${REQ('x')}` } });
  git('add', '.'); git('commit', '-qm', 'plan a-api');
  fs.mkdirSync(path.join(d, 'openspec/changes/archive'), { recursive: true });
  fs.renameSync(path.join(d, 'openspec/changes/a-api'), path.join(d, 'openspec/changes/archive/2026-11-30-a-api'));
  git('add', '-A'); git('commit', '-qm', 'archive a-api');
  const one = facts({ dir: d, change: 'a-api' });
  assert.deepEqual(facts({ dir: d, change: 'a-api' }), one);
  assert.deepEqual(one.commits.map(c => c.subject), ['plan a-api', 'archive a-api']);
});

// 2.1 keep (spec: change-reports "Keep writes the report file", "Report categories")
test('Keep on an active change writes report.md and nothing else', () => {
  const d = project();
  change(d, 'openspec/changes/a-api');
  const before = fs.readdirSync(path.join(d, 'openspec/changes/a-api')).sort();
  const r = keep({ dir: d, change: 'a-api', file: draft(d) });
  assert.equal(r.rel, 'openspec/changes/a-api/report.md');
  assert.equal(r.replaced, false);
  assert.deepEqual(fs.readdirSync(path.join(d, 'openspec/changes/a-api')).sort(), [...before, 'report.md'].sort());
  assert.match(fs.readFileSync(path.join(d, r.rel), 'utf8'), /## What\nAn API\./);
});

test('Report already kept: refused without --replace, replaced with it', () => {
  const d = project();
  change(d, 'openspec/changes/a-api');
  keep({ dir: d, change: 'a-api', file: draft(d) });
  assert.throws(() => keep({ dir: d, change: 'a-api', file: draft(d, '## What\nSecond.\n') }), /already exists: ask the user, then re-run with --replace/);
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/a-api/report.md'), 'utf8'), /An API/);
  assert.equal(keep({ dir: d, change: 'a-api', file: draft(d, '## What\nSecond.\n'), replace: true }).replaced, true);
  assert.match(fs.readFileSync(path.join(d, 'openspec/changes/a-api/report.md'), 'utf8'), /Second\./);
});

test('Suggested category corrected: only the fixed list is kept, an unknown category is refused', () => {
  const d = project();
  change(d, 'openspec/changes/a-api');
  assert.throws(() => keep({ dir: d, change: 'a-api', file: draft(d, null, { categories: 'Bugfix, Added' }) }), /unknown category: Bugfix/);
  keep({ dir: d, change: 'a-api', file: draft(d, null, { categories: '[Fix, Added]' }) });
  assert.deepEqual(parseReport(fs.readFileSync(path.join(d, 'openspec/changes/a-api/report.md'), 'utf8')).categories, ['Fix', 'Added']);
});

test('keep checks the front block: change name, date, mode', () => {
  const d = project();
  change(d, 'openspec/changes/a-api');
  assert.throws(() => keep({ dir: d, change: 'a-api', file: draft(d, null, { change: 'other' }) }), /names change "other"/);
  assert.throws(() => keep({ dir: d, change: 'a-api', file: draft(d, null, { mode: 'long' }) }), /mode must be short or detailed/);
  assert.throws(() => keep({ dir: d, change: 'a-api', file: draft(d, null, { date: 'today' }) }), /date must be YYYY-MM-DD/);
  w(d, 'bare.md', '## What\nx\n');
  assert.throws(() => keep({ dir: d, change: 'a-api', file: 'bare.md' }), /no front block/);
});

test('keep into an archived folder', () => {
  const d = project();
  change(d, 'openspec/changes/archive/2026-11-06-verify-test-timeout');
  const r = keep({ dir: d, change: 'verify-test-timeout', file: draft(d, null, { change: 'verify-test-timeout' }) });
  assert.equal(r.rel, 'openspec/changes/archive/2026-11-06-verify-test-timeout/report.md');
});

// 2.2 parseReport (spec: change-reports "Report file format")
const DETAILED = `---
change: a-api
date: 2026-11-30
mode: detailed
categories: Feature, Added
---
# Report: a-api

## What
An API for boards.

## Why
Boards need saving.

## You should know
- Saves are batched.

## Still open
Nothing.

## How it was checked
npm test, security and code review.

## Capabilities
- \`saving\`

## Decisions
| Picked | Instead of | Downside |
|---|---|---|
| A dry run first | Write at once | One more step \\| slower |

## Different from the plan
None.

## Review findings
None recorded.

## My notes
I liked it.

## Loose ends
None.
`;

test('parseReport: front block, sections in order, the decisions table, a detailed flag', () => {
  const r = parseReport(DETAILED);
  assert.deepEqual([r.change, r.date, r.mode, r.categories, r.title], ['a-api', '2026-11-30', 'detailed', ['Feature', 'Added'], 'Report: a-api']);
  assert.deepEqual(r.sections.map(s => s.key), ['what', 'why', 'know', 'open', 'checked', 'capabilities', 'decisions', 'drift', 'findings', null, 'loose']);
  const dec = r.sections.find(s => s.key === 'decisions');
  assert.equal(dec.detailed, true);
  assert.deepEqual(dec.table.headers, ['Picked', 'Instead of', 'Downside']);
  assert.deepEqual(dec.table.rows, [['A dry run first', 'Write at once', 'One more step | slower']]);
  assert.equal(r.sections[0].detailed, false);
});

test('Hand edit kept: an unknown heading stays in place as plain text', () => {
  const r = parseReport(DETAILED);
  const mine = r.sections[9];
  assert.deepEqual([mine.key, mine.title, mine.text], [null, 'My notes', 'I liked it.']);
});

test('parseReport: a short report, CRLF, and no front block do not throw', () => {
  const short = DETAILED.replace('mode: detailed', 'mode: short').split('## Decisions')[0];
  const r = parseReport(short.replace(/\n/g, '\r\n'));
  assert.equal(r.mode, 'short');
  assert.deepEqual(r.sections.map(s => s.key), ['what', 'why', 'know', 'open', 'checked', 'capabilities']);
  assert.equal(parseReport('## What\nx\n').mode, 'short');
});
