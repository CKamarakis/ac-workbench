// tool-version-sync: a re-sync brings project tools to the tested version (spec: project-starter
// "Re-sync brings tools to the tested version").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { planProject, formatPlan, versionOf, compareVersions } from '../../plugins/kit/scripts/start-plan.mjs';
import { applyProject, formatResult } from '../../plugins/kit/scripts/start-apply.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const imp = {
  name: 'impeccable', tier: 'project-type:web-ui', status: 'adopted', scope: 'project',
  check: 'check impeccable', install: { all: 'install impeccable' }, reviewed_version: 'skill-v4.6.0',
  project_version: { file: '.claude/skills/impeccable/SKILL.md', pattern: '^version: ([0-9.]+)' },
  update: 'npx -y impeccable update -y --project',
};
const openspec = { name: 'openspec', tier: 'global', status: 'adopted', scope: 'machine', check: 'openspec --version', install: { all: 'npm install -g @fission-ai/openspec' }, reviewed_version: '2.2.0', phases: ['build'], skills: { build: '/openspec-apply-change' } };
const registry = { lanes: [], project_types: { 'web-ui': {} }, tools: [openspec, imp] };

// openspec update --dry-run --json as OpenSpec 2.2.0 prints it (trial 2026-11-27).
const dryJson = (n = 0) => JSON.stringify({ changes: Array.from({ length: n }, (_, i) => ({ path: `.claude/skills/openspec-x${i}/SKILL.md`, action: 'update', tool: 'claude' })), notes: [], failures: [] }, null, 2);
const DRY = 'openspec update --dry-run --json';

/** deps: every check passes; `openspec --version` prints cli (or fails when null); the dry run answers `dry`
 * (a { status, stdout, stderr } result, or a function of how many times it ran); records calls and options. */
const fakeDeps = ({ cli = null, dry = { status: 0, stdout: dryJson(0), stderr: '' } } = {}) => {
  const calls = [], opts = {};
  let dryRuns = 0;
  return {
    calls, opts, platform: 'win32',
    run: (cmd, o) => {
      calls.push(cmd);
      opts[cmd] = o;
      if (cmd === 'openspec --version') return cli ? { status: 0, stdout: `${cli}\n`, stderr: '' } : { status: 127, stdout: '', stderr: 'not found' };
      if (cmd === DRY) return typeof dry === 'function' ? dry(dryRuns++) : dry;
      return { status: 0, stdout: 'ok', stderr: '' };
    },
  };
};

function project({ impeccable = null, skills = null } = {}) {
  const dir = tmpDir('kit-versions-');
  fs.mkdirSync(path.join(dir, '.git'));
  fs.mkdirSync(path.join(dir, 'openspec'));
  fs.writeFileSync(path.join(dir, '.claude-kit-marker'), '');
  if (impeccable) {
    fs.mkdirSync(path.join(dir, '.claude/skills/impeccable'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude/skills/impeccable/SKILL.md'), `---\nname: impeccable\nversion: ${impeccable}\n---\n`);
  }
  for (const [name, v] of Object.entries(skills ?? {})) {
    fs.mkdirSync(path.join(dir, `.claude/skills/${name}`), { recursive: true });
    fs.writeFileSync(path.join(dir, `.claude/skills/${name}/SKILL.md`), `---\nname: ${name}\nmetadata:\n  generatedBy: "${v}"\n---\n`);
  }
  return dir;
}
const plan = (dir, deps, extra = {}) => planProject({ dir, registry, type: 'web-ui', version: '9.9.9', today: '2026-10-20', deps, ...extra });
const tool = (p, name) => p.tools.find(t => t.name === name);

test('versions: the first x.y.z in a string; compare by parts', () => {
  assert.equal(versionOf('skill-v4.6.0'), '4.6.0');
  assert.equal(versionOf('1.14.3\n'), '1.14.3');
  assert.equal(versionOf('readme 2026-10-01'), null);
  assert.equal(compareVersions('4.5.0', '4.6.0'), -1);
  assert.equal(compareVersions('1.14.3', '1.13.2'), 1);
  assert.equal(compareVersions('4.6', '4.6.0'), 0);
});

test('project-starter: Old Impeccable', () => {
  const p = plan(project({ impeccable: '4.5.0' }), fakeDeps());
  const t = tool(p, 'impeccable');
  assert.equal(t.action, 'update');
  assert.equal(t.from, '4.5.0');
  assert.equal(t.tested, '4.6.0');
  assert.equal(t.command, imp.update);
  assert.ok(p.changes > 0);
  const text = formatPlan(p);
  assert.match(text, /UPDATE\s+impeccable\s.*4\.5\.0.*tested 4\.6\.0/);
  assert.match(text, /npx -y impeccable update -y --project/);
});

test('project-starter: Newer than tested', () => {
  const p = plan(project({ impeccable: '4.7.0' }), fakeDeps());
  const t = tool(p, 'impeccable');
  assert.equal(t.action, 'present');
  assert.equal(t.newer, '4.7.0');
  assert.match(formatPlan(p), /impeccable.*4\.7\.0, newer than the kit tested \(4\.6\.0\)/);
});

test('same version, or no version recorded: present, nothing to update', () => {
  assert.equal(tool(plan(project({ impeccable: '4.6.0' }), fakeDeps()), 'impeccable').action, 'present');
  assert.equal(tool(plan(project(), fakeDeps()), 'impeccable').action, 'present');
});

test('a missing tool is still an install, not an update', () => {
  const deps = fakeDeps();
  const run = deps.run;
  deps.run = cmd => (cmd === 'check impeccable' ? { status: 1, stdout: '', stderr: '' } : run(cmd));
  assert.equal(tool(plan(project({ impeccable: '4.5.0' }), deps), 'impeccable').action, 'install');
});

// openspec-2-migration D3, D9 (spec: project-starter "Re-sync brings tools to the tested version")
test('project-starter: Old OpenSpec skills', () => {
  const deps = fakeDeps({ cli: '2.2.0', dry: { status: 0, stdout: dryJson(33), stderr: '' } });
  const p = plan(project({ skills: { 'openspec-propose': '1.14.3' } }), deps);
  const t = tool(p, 'openspec-skills');
  assert.equal(t.action, 'update');
  assert.equal(t.from, '33 file(s) out of date');
  assert.equal(t.command, 'openspec update');
  assert.match(formatPlan(p), /UPDATE\s+openspec-skills[\s\S]*removes skills outside[\s\S]*old \/opsx: command files/);
  assert.ok(!deps.calls.includes('openspec update'), 'planning only runs the dry run');
});

test('project-starter: Current OpenSpec skills', () => {
  const p = plan(project(), fakeDeps({ cli: '2.2.0' }));
  assert.equal(tool(p, 'openspec-skills'), undefined);
  assert.ok(!p.warnings.some(w => /Couldn't check/.test(w)));
});

test('probe X5: a banner line before the JSON (even one with a brace) is skipped; JSON with no own line is unreadable', () => {
  const banner = `Note: config {profile} loaded\n${dryJson(2)}\n`;
  assert.equal(tool(plan(project(), fakeDeps({ cli: '2.2.0', dry: { status: 0, stdout: banner, stderr: '' } })), 'openspec-skills').from, '2 file(s) out of date');
  const p = plan(project(), fakeDeps({ cli: '2.2.0', dry: { status: 0, stdout: 'Note: {broken', stderr: '' } }));
  assert.ok(p.warnings.some(w => /Couldn't check OpenSpec skills: its output could not be read/.test(w)), p.warnings.join('\n'));
});

test('the dry run gets a time limit, and no CLI means no check', () => {
  const deps = fakeDeps({ cli: '2.2.0' });
  plan(project(), deps);
  assert.ok(deps.opts[DRY].timeout > 0 && deps.opts[DRY].timeout <= 60000);
  const none = fakeDeps();
  assert.equal(tool(plan(project(), none), 'openspec-skills'), undefined);
  assert.ok(!none.calls.includes(DRY));
});

test('project-starter: Skills check skipped on an old CLI', () => {
  const deps = fakeDeps({ cli: '1.14.3' });
  const p = plan(project({ skills: { 'openspec-propose': '1.13.2' } }), deps);
  assert.ok(!deps.calls.includes(DRY));
  assert.equal(tool(p, 'openspec-skills'), undefined);
  assert.ok(p.warnings.some(w => /needs OpenSpec 2\.1\.0 or newer.*this machine has 1\.14\.3/.test(w)), p.warnings.join('\n'));
});

test('project-starter: Skills check fails (error exit, timeout, unreadable output, reported failure)', () => {
  const cases = [
    [{ status: 1, stdout: '', stderr: 'Error: config.yaml does not parse\nat line 3' }, /config\.yaml does not parse/],
    [{ status: -1, stdout: '', stderr: 'Error: spawnSync ETIMEDOUT' }, /ETIMEDOUT/],
    [{ status: 0, stdout: 'Updating 1 tool(s)...', stderr: '' }, /could not be read/],
    [{ status: 0, stdout: JSON.stringify({ changes: [], notes: [], failures: [{ message: 'EBUSY: file locked' }] }), stderr: '' }, /EBUSY/],
  ];
  for (const [dry, why] of cases) {
    const p = plan(project({ impeccable: '4.5.0' }), fakeDeps({ cli: '2.2.0', dry }));
    const w = p.warnings.find(x => /^Couldn't check OpenSpec skills: /.test(x));
    assert.ok(w && why.test(w) && w.includes('openspec update --dry-run'), p.warnings.join('\n'));
    assert.equal(tool(p, 'openspec-skills'), undefined);
    assert.equal(tool(p, 'impeccable').action, 'update', 'the rest of the re-sync goes on');
  }
});

// openspec-2-migration D10 (spec: project-starter "Kit 2 needs OpenSpec 2.1 or newer")
const NEEDS = /This kit version needs OpenSpec 2\.1\.0 or newer \(tested 2\.2\.0\); this machine has 1\.14\.3\. Finish any open OpenSpec changes first, then update: npm install -g @fission-ai\/openspec/;

test('project-starter: New project on OpenSpec 1.x', () => {
  const dir = tmpDir('kit-versions-new-');
  const p = plan(dir, fakeDeps({ cli: '1.14.3' }));
  const init = p.actions.find(a => a.id === 'openspec');
  assert.equal(init.action, 'skip');
  assert.equal(init.command, undefined);
  assert.equal(p.actions.find(a => a.id === 'openspec/config.yaml'), undefined);
  assert.ok(p.warnings.some(w => NEEDS.test(w)), p.warnings.join('\n'));
  assert.match(formatPlan(p), /SKIP\s+openspec\s+\(needs OpenSpec 2\.1\.0 or newer/);
});

test('project-starter: OpenSpec 2.x older than tested', () => {
  const deps = fakeDeps({ cli: '2.1.0' });
  const p = plan(tmpDir('kit-versions-21-'), deps);
  assert.equal(p.actions.find(a => a.id === 'openspec').command, 'openspec init --scope project --tools claude');
  assert.ok(p.warnings.some(w => /OpenSpec 2\.1\.0 is older than the kit tested \(2\.2\.0\)/.test(w)), p.warnings.join('\n'));
  assert.ok(!p.warnings.some(w => /needs OpenSpec/.test(w)));
});

// verify (spec review, code review)
test('a config set to global gets no openspec update: the conflict is reported, the dry run is not run', () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, 'openspec', 'config.yaml'), 'schema: spec-driven\nskillsScope: global\n');
  const deps = fakeDeps({ cli: '2.2.0', dry: { status: 0, stdout: dryJson(5), stderr: '' } });
  const p = plan(dir, deps);
  assert.ok(!deps.calls.includes(DRY));
  assert.equal(tool(p, 'openspec-skills'), undefined);
  const c = p.actions.find(a => a.id === 'openspec/config.yaml');
  assert.equal(c.action, 'conflict');
  assert.match(c.reason, /"skillsScope: global"[\s\S]*skillsScope: project/);
});

test('a 1.x CLI and an existing config: the kit does not add skillsScope (1.x does not know it)', () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, 'openspec', 'config.yaml'), 'schema: spec-driven\n');
  const c = plan(dir, fakeDeps({ cli: '1.14.3' })).actions.find(a => a.id === 'openspec/config.yaml');
  assert.ok(!String(c.content ?? '').includes('skillsScope'), c.content);
});

test('an OpenSpec version that prints but cannot be read: no init with --scope, and a warning', () => {
  const deps = fakeDeps();
  const run = deps.run;
  deps.run = (cmd, o) => (cmd === 'openspec --version' ? { status: 0, stdout: 'openspec (custom build)\n', stderr: '' } : run(cmd, o));
  const p = plan(tmpDir('kit-versions-unreadable-'), deps);
  assert.equal(p.actions.find(a => a.id === 'openspec').action, 'skip');
  assert.ok(p.warnings.some(w => /Couldn't read the OpenSpec version[\s\S]*custom build[\s\S]*needs OpenSpec 2\.1\.0 or newer/.test(w)), p.warnings.join('\n'));
});

test('the skills update has its own wording in the plan, not a version arrow', () => {
  const p = plan(project(), fakeDeps({ cli: '2.2.0', dry: { status: 0, stdout: dryJson(3), stderr: '' } }));
  assert.match(formatPlan(p), /openspec-skills\s+this project's OpenSpec skills  3 file\(s\) out of date, for this machine's OpenSpec 2\.2\.0/);
  assert.doesNotMatch(formatPlan(p), /out of date -> /);
});

test('project-starter: Old OpenSpec CLI', () => {
  const deps = fakeDeps({ cli: '1.14.3' });
  const p = plan(project(), deps);
  assert.ok(p.warnings.some(w => NEEDS.test(w)), p.warnings.join('\n'));
  assert.match(formatPlan(p), /WARNING\s+This kit version needs OpenSpec/);
  assert.ok(!deps.calls.includes('npm install -g @fission-ai/openspec'));
});

test('apply runs the updates on the yes', () => {
  const dir = project({ impeccable: "4.5.0" });
  const deps = upgrading(dir);
  const r = applyProject({ dir, registry, type: 'web-ui', version: '9.9.9', today: '2026-10-20', deps, home: tmpDir('kit-home-'), accept: 'all' });
  assert.ok(deps.calls.includes(imp.update));
  assert.ok(deps.calls.includes('openspec update'));
  assert.deepEqual(r.tools.updated.map(u => u.name).sort(), ['impeccable', 'openspec-skills']);
  assert.match(formatResult(r), /updated\s+impeccable/);
});

test('project-starter: Files only', () => {
  const dir = project({ impeccable: '4.5.0' });
  const deps = fakeDeps();
  const r = applyProject({ dir, registry, type: 'web-ui', version: '9.9.9', today: '2026-10-20', deps, home: tmpDir('kit-home-'), accept: 'all', filesOnly: true });
  assert.ok(!deps.calls.includes(imp.update));
  assert.ok(r.tools.leftAlone.includes('impeccable'));
  assert.match(formatResult(r), /left alone impeccable/);
});

test('a failed update is reported with a fix and does not stop the rest', () => {
  const dir = project({ impeccable: '4.5.0' });
  const deps = fakeDeps();
  const run = deps.run;
  deps.run = cmd => (cmd === imp.update ? (deps.calls.push(cmd), { status: 1, stdout: '', stderr: 'network down' }) : run(cmd));
  const r = applyProject({ dir, registry, type: 'web-ui', version: '9.9.9', today: '2026-10-20', deps, home: tmpDir('kit-home-'), accept: 'all' });
  assert.ok(r.tools.failed.some(f => f.name === 'impeccable' && /network down/.test(f.error) && f.fix.includes(imp.update)));
  assert.ok(r.written.includes('.claude/kit.json'));
});

// verify (code review): an update is checked by reading the version again; what openspec update removed is named;
// a version that can't be read is said, not hidden.
// openspec-2-migration: the skills are out of date until `openspec update` runs (unless skillsFix is false).
const upgrading = (dir, { cli = '2.2.0', impTo = '4.7.0', skillsFix = true, removed = 'Removed: 8 command files (OpenSpec 2.0 installs skills only)' } = {}) => {
  let fixed = false;
  const deps = fakeDeps({ cli, dry: () => ({ status: 0, stdout: dryJson(fixed ? 0 : 33), stderr: '' }) });
  const run = deps.run;
  deps.run = (cmd, o) => {
    if (cmd === imp.update && impTo) { deps.calls.push(cmd); fs.writeFileSync(path.join(dir, '.claude/skills/impeccable/SKILL.md'), `---\nversion: ${impTo}\n---\n`); return { status: 0, stdout: 'Done!', stderr: '' }; }
    if (cmd === 'openspec update') { deps.calls.push(cmd); fixed = skillsFix; return { status: 0, stdout: `Updated\n${removed}\n`, stderr: '' }; }
    return run(cmd, o);
  };
  return deps;
};

test('an openspec update that leaves skills out of date is reported as failed, with a fix', () => {
  const dir = project();
  const r = applyProject({ dir, registry, type: 'web-ui', version: '9.9.9', today: '2026-10-20', deps: upgrading(dir, { skillsFix: false }), home: tmpDir('kit-home-'), accept: 'all' });
  assert.ok(r.tools.failed.some(f => f.name === 'openspec-skills' && /33 file\(s\) are still out of date/.test(f.error) && f.fix.includes('openspec update')), JSON.stringify(r.tools));
});

test('an update that leaves the version where it was is reported as failed, with a fix', () => {
  const dir = project({ impeccable: '4.5.0' });
  const r = applyProject({ dir, registry, type: 'web-ui', version: '9.9.9', today: '2026-10-20', deps: upgrading(dir, { impTo: null }), home: tmpDir('kit-home-'), accept: 'all' });
  assert.ok(r.tools.failed.some(f => f.name === 'impeccable' && /still 4\.5\.0/.test(f.error)), JSON.stringify(r.tools));
  assert.ok(!r.tools.updated.some(u => u.name === 'impeccable'));
});

test('a real update names the new version and what openspec update removed', () => {
  const dir = project({ impeccable: '4.5.0', skills: { 'openspec-propose': '1.13.2' } });
  const r = applyProject({ dir, registry, type: 'web-ui', version: '9.9.9', today: '2026-10-20', deps: upgrading(dir), home: tmpDir('kit-home-'), accept: 'all' });
  const text = formatResult(r);
  assert.match(text, /updated\s+impeccable 4\.5\.0 -> 4\.7\.0/);
  assert.match(text, /updated\s+openspec-skills \(33 file\(s\) out of date before\), now current for OpenSpec 2\.2\.0[\s\S]*Removed: 8 command files/);
});

test('a version file that exists but does not match the pattern is named in the plan', () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, '.claude/skills/impeccable'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude/skills/impeccable/SKILL.md'), '---\nversion: "4.5.0"\n---\n');
  const p = plan(dir, fakeDeps());
  assert.equal(tool(p, 'impeccable').action, 'present');
  assert.match(formatPlan(p), /impeccable.*version not readable from \.claude\/skills\/impeccable\/SKILL\.md/);
});
