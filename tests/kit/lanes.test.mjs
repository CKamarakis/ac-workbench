import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { laneMap, formatLanes, routingBlock, knowledgeSection, BLOCK_START, BLOCK_END } from '../../plugins/kit/scripts/lanes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const fixture = name => YAML.parse(fs.readFileSync(path.join(repo, 'evals/registry/fixtures', `${name}.yaml`), 'utf8'));
const t = (name, status, phases, extra = {}) => ({ name, status, phases, ...extra });

test('complete map: every phase has exactly one owner or is unowned', () => {
  const map = laneMap(fixture('valid'));
  for (const l of map.lanes) assert.ok(l.owner ? l.conflict.length === 0 : true);
  assert.deepEqual(map.lanes.map(l => l.phase), fixture('valid').phases);
  assert.equal(map.lanes.find(l => l.phase === 'artifacts').owner.name, 'openspec');
  assert.equal(map.lanes.find(l => l.phase === 'build').owner.name, 'superpowers');
});

test('unowned phases are listed', () => {
  const map = laneMap(fixture('valid'));
  assert.deepEqual(map.unowned, ['review']);
  assert.match(formatLanes(map), /review\s+unowned/);
});

test('resolved overlap: the tool listing the other under overlaps defers to it', () => {
  const map = laneMap(fixture('resolved-overlap'));
  const plan = map.lanes.find(l => l.phase === 'plan');
  assert.equal(plan.owner.name, 'openspec');
  assert.deepEqual(plan.alternatives.map(a => a.name), ['superpowers']);
  assert.deepEqual(map.conflicts, []);
});

test('adopted beats trial when neither defers', () => {
  const map = laneMap({ phases: ['build'], tools: [t('a', 'trial', ['build']), t('b', 'adopted', ['build'])] });
  assert.equal(map.lanes[0].owner.name, 'b');
});

test('unresolvable tie is a conflict, never a guess', () => {
  const map = laneMap({ phases: ['build'], tools: [t('a', 'adopted', ['build']), t('b', 'adopted', ['build'])] });
  assert.equal(map.lanes[0].owner, null);
  assert.deepEqual(map.conflicts, [{ phase: 'build', tools: ['a', 'b'] }]);
  assert.match(formatLanes(map), /CONFLICT: a, b/);
});

test('dropped and later tools never own a phase', () => {
  const map = laneMap({ phases: ['build'], tools: [t('old', 'dropped', ['build']), t('soon', 'later', ['build'])] });
  assert.deepEqual(map.unowned, ['build']);
});

test('skip list collects skip_skills of active tools only', () => {
  const map = laneMap({ phases: [], tools: [t('a', 'trial', [], { skip_skills: ['a:x'] }), t('b', 'dropped', [], { skip_skills: ['b:y'] })] });
  assert.deepEqual(map.skip, [{ tool: 'a', skill: 'a:x' }]);
});

test('routing block matches the golden file', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { kitVersion: '0.0.0-test' });
  const golden = fs.readFileSync(path.join(here, 'fixtures', 'routing-block.golden.md'), 'utf8').replace(/\r\n/g, '\n').trimEnd();
  assert.equal(block, golden);
  assert.ok(block.startsWith(BLOCK_START) && block.endsWith(BLOCK_END));
});

test('validator prints the lane map and needs-review flags for an updated tool', async () => {
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync('node', [path.join(repo, 'tools/validate-registry.mjs'), path.join(repo, 'evals/registry/fixtures/needs-review.yaml')], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /superpowers: needs review \(installed 5\.1\.0, reviewed 5\.0\.0\)/);
  assert.match(r.stdout, /Lane map/);
  assert.match(r.stdout, /artifacts\s+openspec/);
  assert.match(r.stdout, /review\s+unowned/);
});

test('skill-routing: Kit owns next and status beside the OpenSpec router', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { kitVersion: '0.0.0-test', knowledgeDir: 'knowledge', qualityGates: true });
  assert.match(block, /"what's next\?", "where are we\?" and "where does this change stand\?" go to `\/kit:next`[^\n]*`\/kit:status`[^\n]*not to OpenSpec's `\/openspec` router/);
  assert.match(block, /Plain OpenSpec requests[^\n]*can go to `\/openspec`/);
  assert.equal(block.match(/\*\*Next and status:\*\*/g).length, 1);
});

test('prd-pipeline 5.2: routing block names the knowledge folder and the PRD handoff', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { kitVersion: '0.0.0-test', knowledgeDir: 'knowledge' });
  assert.match(block, /### Knowledge and PRDs/);
  assert.match(block, /`\/openspec-propose`: take one PRD from `knowledge\/prds\/` as the main input/);
  assert.match(block, /`PRD: knowledge\/prds\/<slug>\.md @ <commit>`/);
  assert.ok(block.endsWith(BLOCK_END));
});

test('prd-parts 3.2: routing block: propose from a part with a parent line; the change offer goes to the part', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { knowledgeDir: 'docs/kb' });
  assert.match(block, /`docs\/kb\/prds\/<slug>\/<part>\.md` with `part-of: <slug>`/);
  assert.match(block, /never from a parent that has parts/);
  assert.match(block, /`PRD parent: docs\/kb\/prds\/<slug>\.md @ <commit>`/);
  assert.match(block, /offer below goes to the part/);
});

test('prd-authoring: Several PRDs, Draft PRD (most recent by default, never a stop)', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { knowledgeDir: 'knowledge' });
  assert.match(block, /else the most recently updated one with no `change` \(say which, and name the others so the user can switch\)/);
  assert.match(block, /isn't `Ready` gets a one-line note, never a stop/);
});

test('followups 5.7: routing block carries the library docs rule (npx, no sign-in)', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { knowledgeDir: 'knowledge', libraryDocs: true });
  assert.match(block, /### Library docs/);
  assert.match(block, /npx -y ctx7@latest library <name>/);
  assert.match(block, /No install or sign-in is needed/);
  assert.match(block, /error that comes from a library/);
  assert.ok(block.endsWith(BLOCK_END));
});

test('quality-gates 5.2: routing block carries the verify-before-archive rules, and no flow judge', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true });
  assert.match(block, /### Quality gates/);
  assert.doesNotMatch(block, /kit:judge|SuperSpec/i);
  assert.match(block, /Before `\/openspec-archive-change`, run `\/kit:verify`/);
  assert.match(block, /only when the user explicitly asks, with their reason/);
});

test('build-readiness 5.2: routing block carries the /kit:ready and Given/When/Then rules; earlier lines unchanged', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true });
  assert.match(block, /before `\/openspec-apply-change`, offer `\/kit:ready`/);
  assert.match(block, /It warns and never blocks\./);
  assert.match(block, /Given\/When\/Then stories, write the scenarios from them; add a `- \*\*GIVEN\*\*` line/);
  const lines = block.split('\n');
  const ready = lines.findIndex(l => l.includes('offer `/kit:ready`'));
  const verify = lines.findIndex(l => l.includes('Before `/openspec-archive-change`, run `/kit:verify`'));
  assert.ok(ready >= 0 && verify > ready, 'ready comes before verify');
  assert.equal(routingBlock(laneMap(fixture('resolved-overlap')), {}).includes('/kit:ready`: it lists'), false, 'only with qualityGates');
});

test('change-reports 3.3: the real registry has a report phase before close, owned by the kit with /kit:report; the quality gates never ask for one', () => {
  const reg = YAML.parse(fs.readFileSync(path.join(repo, 'toolkit.yaml'), 'utf8'));
  assert.equal(reg.phases.indexOf('report'), reg.phases.indexOf('close') - 1);
  const lane = laneMap(reg).lanes.find(l => l.phase === 'report');
  assert.equal(lane.owner.name, 'kit');
  assert.equal(lane.owner.skill, '/kit:report');
  // Reports are never required (spec: change-reports): the routing rules add no reminder.
  assert.doesNotMatch(routingBlock(laneMap(reg), { qualityGates: true }).split('| Phase |')[0] + routingBlock(laneMap(reg), { qualityGates: true }).split('### Quality gates')[1], /kit:report/);
});

test('kit-docs 5.3: the real registry has a docs phase after close, owned by the kit with /kit:docs', () => {
  const reg = YAML.parse(fs.readFileSync(path.join(repo, 'toolkit.yaml'), 'utf8'));
  assert.equal(reg.phases.indexOf('docs'), reg.phases.indexOf('close') + 1);
  const lane = laneMap(reg).lanes.find(l => l.phase === 'docs');
  assert.equal(lane.owner.name, 'kit');
  assert.equal(lane.owner.skill, '/kit:docs');
});

// roadmap-structure 4.3 (spec skill-routing "Roadmap phase in the lane map")
test('the real registry has a roadmap phase, owned by the kit with /kit:roadmap', () => {
  const reg = YAML.parse(fs.readFileSync(path.join(repo, 'toolkit.yaml'), 'utf8'));
  const lane = laneMap(reg).lanes.find(l => l.phase === 'roadmap');
  assert.equal(lane.owner.name, 'kit');
  assert.equal(lane.owner.skill, '/kit:roadmap');
});

// kit-status 3.1 (spec skill-routing "Status phase in the lane map")
test('the real registry has a status phase, owned by the kit with /kit:status', () => {
  const reg = YAML.parse(fs.readFileSync(path.join(repo, 'toolkit.yaml'), 'utf8'));
  const lane = laneMap(reg).lanes.find(l => l.phase === 'status');
  assert.equal(lane.owner.name, 'kit');
  assert.equal(lane.owner.skill, '/kit:status');
});

// kit-harness-review 2.1: assess phase; kit issues go to GitHub, never /kit:feedback
test('the real registry has an assess phase owned by the kit with /kit:harness-review', () => {
  const reg = YAML.parse(fs.readFileSync(path.join(repo, 'toolkit.yaml'), 'utf8'));
  const lane = laneMap(reg).lanes.find(l => l.phase === 'assess');
  assert.equal(lane.owner.name, 'kit');
  assert.equal(lane.owner.skill, '/kit:harness-review');
});

test('the routing block sends kit issues to GitHub and never names /kit:feedback', () => {
  const reg = YAML.parse(fs.readFileSync(path.join(repo, 'toolkit.yaml'), 'utf8'));
  const block = routingBlock(laneMap(reg), { kitVersion: 'x' });
  assert.doesNotMatch(block, /kit:feedback/);
  assert.match(block, /\| kit-issues \| `github\.com\/CKamarakis\/ac-workbench\/issues` \|/);
});

// loose-ends 2.2, 2.3 (spec skill-routing "Loose ends phase in the lane map", "Loose ends rule in the routing block")
test('the real registry has a loose-ends phase, owned by the kit with /kit:loose-ends', () => {
  const reg = YAML.parse(fs.readFileSync(path.join(repo, 'toolkit.yaml'), 'utf8'));
  const lane = laneMap(reg).lanes.find(l => l.phase === 'loose-ends');
  assert.equal(lane.owner.name, 'kit');
  assert.equal(lane.owner.skill, '/kit:loose-ends');
});

test('the routing block carries the end-of-step loose ends rule', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { knowledgeDir: 'knowledge' });
  assert.match(block, /- Loose ends: during a step .*At the end of the step, offer them once as one numbered list through `\/kit:loose-ends` \(`knowledge\/loose-ends\/`, one file each\)/);
});

// explore-stage 3.1 (spec skill-routing "Explore rule in the routing block")
test('the routing block carries the explore rule naming /kit:explore-record', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { knowledgeDir: 'knowledge' });
  assert.match(block, /- Explore: a flow starts at `\/openspec-explore` .*Notes are input an explore reads, never a step of their own\. .*with `\/kit:explore-record` by default, without asking/);
});

test('build-safeguards 2.3: routing block tells apply to follow design.md Safeguards (worktree from the branch, subagents only when chosen)', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true });
  assert.match(block, /At `\/openspec-apply-change`, follow the `## Safeguards` section/);
  assert.match(block, /with `\/kit:worktree` \(`\.claude\/worktrees\/<change>` on branch `wt\/<change>`/);
  assert.match(block, /EnterWorktree/);
  assert.match(block, /No Safeguards section: build in the current branch, with no worktree and no group reviews\./);
});

// github-issue-fixes 4.1 (spec: skill-routing "Command shapes for worktree builds"; issue #3)
test('skill-routing: Worktree chosen: the rule names one command per call, scratchpad scripts, no heredocs or chains', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true });
  assert.match(block, /isolation refuses commands it cannot check \(seen: heredocs, chained commands with `&&` or `;`, `cd`, commands built from variables\)/);
  assert.match(block, /run one simple command per call, write any multi-step script as a file in the scratchpad and run that file/);
  assert.ok(block.indexOf('one simple command per call') < block.indexOf('After `/kit:verify` offer'), 'said before the merge-back step');
  assert.match(block, /No Safeguards section: build in the current branch, with no worktree and no group reviews\./, 'No worktree: unchanged');
});

test('worktree-cleanup 1.1: after the merge back, the routing block offers to remove the worktree and branch, never forcing', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true });
  assert.match(block, /Once the merge back succeeds, offer once to remove the worktree and its branch, on a yes/);
  assert.match(block, /`ExitWorktree`, then remove it with `\/kit:worktree`, which never forces\./);
  assert.match(block, /If it refuses .* remove nothing by hand\. On a no, keep both\./);
});

// smooth-worktrees 3.1 (spec: skill-routing "Worktree script in the routing block")
test('skill-routing: Worktree script: set up and removed with /kit:worktree, review diff in .kit-tmp/', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true });
  assert.match(block, /create and set it up from the current branch with `\/kit:worktree`/);
  assert.match(block, /Save a large review diff in the worktree's `\.kit-tmp\/`, not in `\.git`\./);
  assert.doesNotMatch(block, /git worktree remove/);
});

test('visual-check 2.2: Quality gates carry the visual check rule, asked only on "ask", run before verify', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true });
  const gates = block.split('### Quality gates')[1];
  assert.match(gates, /start of `\/openspec-apply-change`, load `\/kit:visual-check` and run its offer step \(`visual\.mjs offer`\)/);
  assert.match(gates, /Only when it says `ask`, ask once/);
  assert.match(gates, /before `\/kit:verify`/);
  assert.ok(gates.indexOf('Visual check') < gates.indexOf('Before `/openspec-archive-change`'));
  assert.equal(routingBlock(laneMap(fixture('resolved-overlap')), {}).includes('kit:visual-check'), false, 'only with qualityGates');
});

test('skill-routing: Layout hard to picture - the routing block offers a mockup kept inside .git (mockups-while-planning)', () => {
  const block = knowledgeSection('knowledge').join('\n');
  const rule = block.split('\n').find(l => l.startsWith('- Mockups while planning'));
  assert.ok(rule, 'rule present');
  for (const w of ['/openspec-explore', '/kit:prd', '/openspec-propose', '<git-dir>/kit-mockup.html', 'git rev-parse --git-dir', 'scratch folder', 'xdg-open', 'never committed', 'offer once', 'when the user asks', 'Never for planning with no screen']) assert.ok(rule.includes(w), w);
});

test('skill-routing: Release asked', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { kitVersion: '0.0.0-test', knowledgeDir: 'knowledge', qualityGates: true });
  assert.match(block, /When the user asks to tag or release a version, offer `\/kit:health` once before it.*On a no, go on without it/);
});

test('faster-verify 4.3: Quality gates carry the test-first rule for bug fixes and the fix-all rule', () => {
  const gates = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true }).split('### Quality gates')[1];
  assert.match(gates, /Test first for bug fixes: .*write a test that fails on the current code, run it and see it fail, then fix the code and see it pass/);
  assert.match(gates, /When a test isn't practical .*say why instead/);
  assert.match(gates, /Fix all means all: .*fix every item or name it with a reason, and check the list item by item before verify runs again \(`verify\.mjs open`/);
});

test('faster-verify 5.2: group review steps in the Safeguards rule; no Superpowers or subagent build; old subagents choice builds without them', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true });
  assert.match(block, /Group review chosen \(spec review after each task group\): when the last task of a `## N\.` group in `tasks\.md` is done, take that group's diff/);
  assert.match(block, /send it to the `kit:spec-reviewer` agent with the change name and the group's title, fix the findings you accept before the next group starts/);
  assert.match(block, /add one line to `apply\.md` under "Group reviews"/);
  assert.match(block, /An older change whose Safeguards chose subagents: build without subagents or Superpowers/);
  assert.doesNotMatch(block, /subagent-driven-development|Subagents chosen/);
});

test('design-system: Companion file refresh offered after kit edits - the registration rule offers the refresh and never stamps', () => {
  const gates = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true }).split('### Quality gates')[1];
  assert.match(gates, /the entry goes into `\.impeccable\/design-full\.md`/);
  assert.match(gates, /offer once at the end to refresh Impeccable's companion file with `\/impeccable document`, companion only\. Never run `impeccable design-sidecar stamp` yourself/);
});

test('skill-routing: Registration while building - Rule in the routing block (component-page 3.4)', () => {
  const gates = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true }).split('### Quality gates')[1];
  assert.match(gates, /Registration while building: during `\/openspec-apply-change`, a component the change's `## Reuse` section marks `register` gets its DESIGN\.md entry naming its file, and its story when the project has the component page \(`design-system\.mjs stories`\), in the same change/);
});

// offer-close-after-archive 1.4 (spec: skill-routing "Close rule in the routing block")
test('skill-routing: Yes after the archive, Archive and close asked together - the agent asks once and runs close itself', () => {
  const gates = routingBlock(laneMap(fixture('resolved-overlap')), { qualityGates: true }).split('### Quality gates')[1];
  const line = gates.split('\n').find(l => l.startsWith('- Right after an archive'));
  assert.match(line, /ask once whether to close it now/);
  assert.match(line, /On a yes, run `\/kit:close` yourself/);
  assert.match(line, /On a no, record it with `close\.mjs not-now --change <name>`/);
  assert.match(line, /already asked to close, run it without asking/);
  assert.doesNotMatch(line, /;/);
});

test('skill-routing: Off-track fix committed - the note goes in the same commit as the fix', () => {
  const block = routingBlock(laneMap(fixture('resolved-overlap')), { kitVersion: '0.0.0-test', knowledgeDir: 'knowledge' });
  assert.match(block, /gets one line with `\/kit:roadmap` \(`note`\), written before the fix is committed so both go in the same commit/);
});
