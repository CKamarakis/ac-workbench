// L40: smoke:check compares the kit files' content with what the last passing run saw, committed or not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { tmpDir } from '../../tools/test-root.mjs';
import { check, fingerprint } from '../../tools/smoke-check.mjs';

const git = (d, ...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: d, encoding: 'utf8' });
const w = (d, rel, text) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), text); };

function repo() {
  const d = tmpDir('kit-smoke-check-');
  git(d, 'init', '-q');
  w(d, 'plugins/kit/scripts/a.mjs', 'one\n');
  w(d, 'README.md', 'not a kit file\n');
  git(d, 'add', '.'); git(d, 'commit', '-q', '-m', 'base');
  return d;
}
const head = d => git(d, 'rev-parse', 'HEAD').stdout.trim();
const record = (d, extra = {}) => { const f = path.join(d, '.smoke-pass.json'); fs.writeFileSync(f, JSON.stringify({ commit: head(d), date: '2026-12-19', platform: 'win32', ...extra })); return f; };

test('smoke:check: a pass on uncommitted kit files counts; an edit, a new file or a removed file after it does not', () => {
  const d = repo();
  w(d, 'plugins/kit/scripts/a.mjs', 'two\n');
  w(d, 'plugins/kit/skills/x/SKILL.md', 'new\n');
  const f = record(d, { files: fingerprint(d) });
  assert.deepEqual([check({ repo: d, record: f }).code, check({ repo: d, record: f }).files], [0, []]);
  // Committing what was tested changes nothing.
  git(d, 'add', '.'); git(d, 'commit', '-q', '-m', 'tested');
  assert.equal(check({ repo: d, record: f }).code, 0);
  w(d, 'README.md', 'changed, not a kit file\n');
  assert.equal(check({ repo: d, record: f }).code, 0);
  w(d, 'plugins/kit/scripts/a.mjs', 'three\n');
  w(d, 'plugins/kit/hooks/h.mjs', 'added\n');
  fs.rmSync(path.join(d, 'plugins/kit/skills/x/SKILL.md'));
  const c = check({ repo: d, record: f });
  assert.equal(c.code, 3);
  assert.deepEqual(c.files, ['plugins/kit/hooks/h.mjs', 'plugins/kit/scripts/a.mjs', 'plugins/kit/skills/x/SKILL.md']);
});

test('smoke:check: an older record without files still compares by commit', () => {
  const d = repo();
  const f = record(d);
  assert.equal(check({ repo: d, record: f }).code, 0);
  w(d, 'plugins/kit/scripts/a.mjs', 'two\n');
  assert.deepEqual(check({ repo: d, record: f }).files, ['plugins/kit/scripts/a.mjs']);
});
