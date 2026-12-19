import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { check, isKitFile, format, fingerprint } from './smoke-check.mjs';
import { tmpDir } from '../tools/test-root.mjs';

// kit-cross-platform 5.1: a throwaway git repo shaped like this one
function repo() {
  const dir = tmpDir('kit-smokecheck-');
  const git = (...a) => spawnSync('git', a, { cwd: dir, encoding: 'utf8' });
  git('init', '-q');
  git('config', 'user.email', 't@example.com');
  git('config', 'user.name', 't');
  const write = (rel, s = 'x') => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), s); };
  write('plugins/kit/scripts/verify.mjs');
  write('docs/roadmap.md');
  git('add', '-A');
  git('commit', '-qm', 'init');
  const head = git('rev-parse', 'HEAD').stdout.trim();
  const record = path.join(dir, '.smoke-pass.json');
  const pass = (commit = head) => fs.writeFileSync(record, JSON.stringify({ commit, date: '2026-10-13', platform: 'win32', openspec: '1.13.2' }));
  return { dir, git, write, head, record, pass };
}

test('kit paths: scripts, hooks, skills, templates, data, manifests and the registry count; docs do not', () => {
  for (const f of ['plugins/kit/scripts/a.mjs', 'plugins/kit/hooks/h.mjs', 'plugins/kit/skills/x/SKILL.md', 'plugins/kit/templates/t.md',
    'plugins/kit/data/toolkit.json', 'plugins/kit/.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', 'toolkit.yaml']) assert.ok(isKitFile(f), f);
  for (const f of ['docs/roadmap.md', 'knowledge/notes/n.md', 'openspec/changes/x/tasks.md', 'evals/next/runs/r.json', 'README.md']) assert.ok(!isKitFile(f), f);
});

test('script changed since the last pass: recommended, exit 3, file listed, system shown', () => {
  const r = repo();
  r.pass();
  r.write('plugins/kit/scripts/verify.mjs', 'changed');
  r.git('commit', '-qam', 'edit');
  const c = check({ repo: r.dir, record: r.record });
  assert.equal(c.code, 3);
  assert.deepEqual(c.files, ['plugins/kit/scripts/verify.mjs']);
  const text = format(c);
  assert.match(text, /smoke test recommended: 1 kit file changed/);
  assert.match(text, /plugins\/kit\/scripts\/verify\.mjs/);
  assert.match(text, /last pass: .*Windows/);
});

test('uncommitted and untracked kit files count too', () => {
  const r = repo();
  r.pass();
  r.write('plugins/kit/skills/new/SKILL.md');
  r.write('toolkit.yaml');
  assert.deepEqual(check({ repo: r.dir, record: r.record }).files, ['plugins/kit/skills/new/SKILL.md', 'toolkit.yaml']);
});

test('only docs changed: not needed, exit 0', () => {
  const r = repo();
  r.pass();
  r.write('docs/roadmap.md', 'changed');
  r.git('commit', '-qam', 'docs');
  const c = check({ repo: r.dir, record: r.record });
  assert.equal(c.code, 0);
  assert.match(format(c), /smoke test not needed/);
});

test('no record, or a commit git does not know: recommended with the reason', () => {
  const r = repo();
  const none = check({ repo: r.dir, record: r.record });
  assert.equal(none.code, 3);
  assert.match(format(none), /no smoke pass recorded/);
  r.pass('0123456789abcdef0123456789abcdef01234567');
  const gone = check({ repo: r.dir, record: r.record });
  assert.equal(gone.code, 3);
  assert.match(format(gone), /not found in git/);
});

// smoke-check-content (L40): the record holds each kit file's content hash, so a run on uncommitted files counts.
const passWithFiles = r => fs.writeFileSync(r.record, JSON.stringify({ commit: r.head, date: '2026-12-19', platform: 'win32', files: fingerprint(r.dir) }));

test('passed on uncommitted files: not needed, before and after committing them', () => {
  const r = repo();
  r.write('plugins/kit/scripts/verify.mjs', 'edited, not committed');
  r.write('plugins/kit/skills/x/SKILL.md', 'new');
  passWithFiles(r);
  assert.deepEqual([check({ repo: r.dir, record: r.record }).code, check({ repo: r.dir, record: r.record }).files], [0, []]);
  r.git('add', '-A'); r.git('commit', '-qm', 'tested');
  assert.equal(check({ repo: r.dir, record: r.record }).code, 0);
  r.write('docs/roadmap.md', 'docs only');
  assert.equal(check({ repo: r.dir, record: r.record }).code, 0);
});

test('content record: an edit, an added and a removed kit file after the run are listed', () => {
  const r = repo();
  r.write('plugins/kit/skills/x/SKILL.md', 'new');
  passWithFiles(r);
  r.write('plugins/kit/scripts/verify.mjs', 'changed after the run');
  r.write('plugins/kit/hooks/h.mjs', 'added');
  fs.rmSync(path.join(r.dir, 'plugins/kit/skills/x/SKILL.md'));
  const c = check({ repo: r.dir, record: r.record });
  assert.equal(c.code, 3);
  assert.deepEqual(c.files, ['plugins/kit/hooks/h.mjs', 'plugins/kit/scripts/verify.mjs', 'plugins/kit/skills/x/SKILL.md']);
});

test('pass recorded by an older kit (no files): compared by commit, as before', () => {
  const r = repo();
  r.pass();
  assert.equal(check({ repo: r.dir, record: r.record }).code, 0);
  r.write('plugins/kit/scripts/verify.mjs', 'changed');
  assert.deepEqual(check({ repo: r.dir, record: r.record }).files, ['plugins/kit/scripts/verify.mjs']);
});
