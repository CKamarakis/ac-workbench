import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { plan, apply, formatPlan, formatResult } from '../../plugins/kit/scripts/setup.mjs';

const tool = (name, extra = {}) => ({
  name, status: 'adopted', scope: 'machine',
  check: `check ${name}`, install: { win32: `install ${name}` }, ...extra,
});

// Fake machine: `installed` is the set of present tools; install commands add to it unless listed in `broken`.
function fakeDeps({ installed = [], broken = [], userPlugins = {} } = {}) {
  const have = new Set(installed);
  const calls = [];
  return {
    calls, have,
    deps: {
      platform: 'win32',
      userSettings: () => ({ enabledPlugins: userPlugins }),
      run: (command) => {
        calls.push(command);
        const [verb, name] = command.split(' ');
        if (verb === 'check') return have.has(name) ? { status: 0, stdout: `${name} 1.0`, stderr: '' } : { status: 1, stdout: '', stderr: `${name}: not found` };
        if (verb === 'install') {
          if (broken.includes(name)) return { status: 1, stdout: '', stderr: `download of ${name} failed` };
          have.add(name);
          return { status: 0, stdout: 'ok', stderr: '' };
        }
        return { status: 127, stdout: '', stderr: 'unknown' };
      },
    },
  };
}

const registry = tools => ({ tools });

test('fresh machine: every adopted/trial machine tool is installed and listed', () => {
  const m = fakeDeps();
  const r = apply(registry([tool('git'), tool('gh', { status: 'trial' }), tool('jq')]), { deps: m.deps });
  assert.deepEqual(r.installed, ['git', 'gh', 'jq']);
  assert.deepEqual(r.failed, []);
  assert.match(formatResult(r), /3 installed, 0 failed/);
});

test('partial: only the missing tools are installed', () => {
  const m = fakeDeps({ installed: ['git'] });
  const r = apply(registry([tool('git'), tool('jq')]), { deps: m.deps });
  assert.deepEqual(r.installed, ['jq']);
  assert.deepEqual(r.present, ['git']);
  assert.ok(!m.calls.includes('install git'));
});

test('all present: nothing to do, nothing installed (idempotent second run)', () => {
  const reg = registry([tool('git'), tool('jq')]);
  const m = fakeDeps();
  apply(reg, { deps: m.deps });
  const before = m.calls.filter(c => c.startsWith('install')).length;
  const second = apply(reg, { deps: m.deps });
  assert.deepEqual(second.installed, []);
  assert.equal(m.calls.filter(c => c.startsWith('install')).length, before);
  assert.match(formatResult(second), /Nothing to do/);
  assert.match(formatPlan(plan(reg, m.deps)), /Nothing to do/);
});

test('dropped and later entries are never installed and not listed as missing', () => {
  const m = fakeDeps();
  const p = plan(registry([tool('old', { status: 'dropped' }), tool('maybe', { status: 'later' }), tool('git')]), m.deps);
  assert.deepEqual(p.missing.map(x => x.name), ['git']);
  assert.deepEqual(p.skipped.map(x => x.name), ['old', 'maybe']);
  assert.ok(!m.calls.some(c => c.endsWith(' old') || c.endsWith(' maybe')));
});

test('project-scope entries are skipped by machine setup', () => {
  const m = fakeDeps();
  const p = plan(registry([tool('superpowers', { scope: 'project', status: 'trial' })]), m.deps);
  assert.deepEqual(p.missing, []);
  assert.match(p.skipped[0].reason, /project scope/);
});

test('one failing install is reported with a fix hint and does not stop the others', () => {
  const m = fakeDeps({ broken: ['gh'] });
  const r = apply(registry([tool('git'), tool('gh'), tool('jq')]), { deps: m.deps });
  assert.deepEqual(r.installed, ['git', 'jq']);
  assert.equal(r.failed.length, 1);
  assert.equal(r.failed[0].name, 'gh');
  assert.match(r.failed[0].error, /download of gh failed/);
  assert.match(r.failed[0].hint, /install gh/);
});

test('install that succeeds but the check still fails is a failure with a PATH hint', () => {
  const m = fakeDeps();
  m.deps.run = (cmd) => (cmd.startsWith('install') ? { status: 0, stdout: '', stderr: '' } : { status: 1, stdout: '', stderr: '' });
  const r = apply(registry([tool('jq')]), { deps: m.deps });
  assert.match(r.failed[0].error, /new terminal/);
});

test('apply can be limited to named tools', () => {
  const m = fakeDeps();
  const r = apply(registry([tool('git'), tool('jq')]), { only: ['jq'], deps: m.deps });
  assert.deepEqual(r.installed, ['jq']);
});

test('check_match: present only when the check output matches', () => {
  const m = fakeDeps({ installed: ['market'] });
  const p = plan(registry([tool('market', { check_match: 'superpowers-marketplace' })]), m.deps);
  assert.deepEqual(p.missing.map(x => x.name), ['market']);
});

test('warns when a project-scope plugin is enabled in user settings', () => {
  const m = fakeDeps({ userPlugins: { 'superpowers@superpowers-marketplace': true, 'kit@ac-workbench': true } });
  const p = plan(registry([tool('superpowers', { scope: 'project', status: 'trial' })]), m.deps);
  assert.equal(p.warnings.length, 1);
  assert.match(p.warnings[0], /superpowers@superpowers-marketplace.*user scope/);
});

// kit-per-project 2.1 (spec tool-setup "Kit found installed at user level", "Fresh machine gets the marketplace, not the kit")
test('kit at user level: warning gives the safe order (per project first, then uninstall the user-level kit)', () => {
  const m = fakeDeps({ userPlugins: { 'kit@ac-workbench': true } });
  const p = plan(registry([tool('kit', { scope: 'project', plugin: 'kit@ac-workbench' })]), m.deps);
  assert.equal(p.warnings.length, 1);
  assert.match(p.warnings[0], /first install it per project.*kit@ac-workbench --scope project.*then.*claude plugin uninstall kit@ac-workbench --scope user/s);
});

test('real registry, fresh machine: the kit marketplace is missing; the kit itself is skipped as project scope', () => {
  const real = JSON.parse(fs.readFileSync(new URL('../../plugins/kit/data/toolkit.json', import.meta.url), 'utf8'));
  const p = plan(real, fakeDeps().deps);
  assert.ok(p.missing.some(x => x.name === 'ac-workbench-marketplace'));
  assert.match(p.skipped.find(x => x.name === 'kit').reason, /project scope/);
  assert.ok(!p.missing.some(x => x.name === 'kit'));
});

// kit-cross-platform 2.2, 2.3: install command per platform; missing Homebrew
import { installFor } from '../../plugins/kit/scripts/setup.mjs';

test('installFor: platform key wins over all; all when no key; null when neither', () => {
  const e = { install: { win32: 'winget x', all: 'brew install x' } };
  assert.equal(installFor(e, 'win32'), 'winget x');
  assert.equal(installFor(e, 'darwin'), 'brew install x');
  assert.equal(installFor({ install: { win32: 'w' } }, 'linux'), null);
  assert.equal(installFor({}, 'linux'), null);
});

test('mac without Homebrew: brew installs fail with the brew.sh hint and run nothing; npm still installs', () => {
  const m = fakeDeps();
  m.deps.platform = 'darwin';
  m.deps.hasBrew = () => false;
  const gh = tool('gh', { install: { win32: 'install gh', darwin: 'brew install gh' } });
  const os = tool('openspec', { install: { all: 'install openspec' } });
  const r = apply(registry([gh, os]), { deps: m.deps });
  assert.deepEqual(r.installed, ['openspec']);
  assert.equal(r.failed[0].name, 'gh');
  assert.match(r.failed[0].error + r.failed[0].hint, /https:\/\/brew\.sh/);
  assert.match(r.failed[0].hint, /re-run \/kit:setup/);
  assert.ok(!m.calls.some(c => c.startsWith('brew')), 'no brew command run');
});

test('mac with Homebrew: runs the darwin command', () => {
  const m = fakeDeps();
  m.deps.platform = 'darwin';
  m.deps.hasBrew = () => true;
  const jq = tool('jq', { install: { win32: 'install jq', darwin: 'install jq' } });
  assert.deepEqual(apply(registry([jq]), { deps: m.deps }).installed, ['jq']);
});

// kit-followups 2.2: install: none never runs, even when its check fails
test('install: none -> nothing to install, no command run', () => {
  const m = fakeDeps();
  const builtins = tool('builtins', { install: 'none', install_note: 'part of Claude Code' });
  const p = plan(registry([builtins]), m.deps);
  assert.deepEqual(p.missing, []);
  assert.match(p.skipped[0].reason, /nothing to install: part of Claude Code/);
  const r = apply(registry([builtins]), { deps: m.deps });
  assert.deepEqual(r.failed, []);
  assert.ok(!m.calls.some(c => c.startsWith('install') || c.startsWith('none')), 'no install command run');
  assert.equal(installFor(builtins, 'win32'), null);
});

// kit-followups verify C9: one definition of "nothing to install"
import { nothingToInstall } from '../../plugins/kit/scripts/setup.mjs';
test('C9: nothingToInstall is the single check for install: none', () => {
  assert.equal(nothingToInstall({ install: 'none' }), true);
  assert.equal(nothingToInstall({ install: { all: 'x' } }), false);
  assert.equal(nothingToInstall({}), false);
});

// kit-per-project verify C10: the warning matches the entry's plugin id, not just its name
test('user-scope warning matches the plugin id: kit@<other-marketplace> gets no kit warning', () => {
  const kitEntry = tool('kit', { scope: 'project', plugin: 'kit@ac-workbench' });
  assert.deepEqual(plan(registry([kitEntry]), fakeDeps({ userPlugins: { 'kit@other-market': true } }).deps).warnings, []);
  assert.equal(plan(registry([kitEntry]), fakeDeps({ userPlugins: { 'kit@ac-workbench': true } }).deps).warnings.length, 1);
});

// openspec-2-migration D16 (spec: tool-setup "Two OpenSpec installs named")
import { copiesWarning } from '../../plugins/kit/scripts/setup.mjs';
test('tool-setup: Two OpenSpec installs with different versions get one warning naming both', () => {
  const m = fakeDeps({ installed: ['openspec'] });
  m.deps.copies = () => [{ path: 'C:/fnm/openspec.cmd', version: '2.2.0' }, { path: 'C:/AppData/npm/openspec.cmd', version: '1.14.3' }];
  const w = plan(registry([tool('openspec')]), m.deps).warnings;
  assert.equal(w.length, 1);
  assert.match(w[0], /C:\/fnm\/openspec\.cmd \(2\.2\.0, runs first\); C:\/AppData\/npm\/openspec\.cmd \(1\.14\.3\)/);
  assert.match(formatPlan(plan(registry([tool('openspec')]), m.deps)), /WARNING\s+OpenSpec is installed more than once/);
});

test('two-installs warning: "runs first" is the first copy found, even when its version is not readable', () => {
  const w = copiesWarning('OpenSpec', [{ path: 'A', version: null }, { path: 'B', version: '2.2.0' }, { path: 'C', version: '1.14.3' }]);
  assert.match(w, /A \(version not readable, runs first\); B \(2\.2\.0\); C \(1\.14\.3\)/);
});

test('tool-setup: One install, or the same version twice: no warning', () => {
  assert.equal(copiesWarning('OpenSpec', [{ path: 'a', version: '2.2.0' }]), null);
  assert.equal(copiesWarning('OpenSpec', [{ path: 'a', version: '2.2.0' }, { path: 'b', version: '2.2.0' }]), null);
  assert.equal(copiesWarning('OpenSpec', [{ path: 'a', version: '2.2.0' }, { path: 'b', version: null }]), null);
  const m = fakeDeps({ installed: ['openspec'] });
  m.deps.copies = () => [{ path: 'a', version: '2.2.0' }];
  assert.deepEqual(plan(registry([tool('openspec')]), m.deps).warnings, []);
});
