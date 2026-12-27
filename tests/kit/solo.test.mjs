// several-people-on-one-repo 6.1 (design D7, "Solo projects unchanged"): a solo project in the kit 2.6 format (one
// loose-ends.md, one drift-log.md, the full order in roadmap.md) prints the same next, status, roadmap report and
// loose ends list as before. fixtures/solo/expected.txt was printed by the kit at 6fa3769, before this change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpDir } from '../../tools/test-root.mjs';
import { locate } from '../../plugins/kit/scripts/locate.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const hasGit = Boolean(spawnSync('git', ['--version']).stdout);
const script = n => at(`../../plugins/kit/scripts/${n}.mjs`);

test('solo project: next, status, roadmap report and loose ends print the same as before, and reading writes nothing', { skip: !hasGit }, () => {
  const d = tmpDir('kit-solo-');
  spawnSync(process.execPath, [at('./fixtures/solo/make.mjs'), d]);
  const run = (n, ...a) => spawnSync(process.execPath, [script(n), ...a, '--dir', d], { encoding: 'utf8' }).stdout;
  const sections = text => Object.fromEntries(text.split(/^== /m).filter(Boolean).map(s => [s.slice(0, s.indexOf('\n')), s.slice(s.indexOf('\n') + 1).replace(/\r\n/g, '\n')]));
  const want = sections(fs.readFileSync(at('./fixtures/solo/expected.txt'), 'utf8').replace(/\r\n/g, '\n')); // git may check it out with CRLF (a new worktree on Windows)
  const got = { status: run('status'), roadmap: run('roadmap', 'report'), loose: run('loose-ends', 'list') };
  // next asks the openspec program; without it the suggestion is a different one, before and after alike.
  if (locate('openspec')) got.next = run('next');
  for (const [k, v] of Object.entries(got)) assert.equal(v, want[k], k);
  assert.equal(spawnSync('git', ['status', '--porcelain'], { cwd: d, encoding: 'utf8' }).stdout, '', 'nothing written');
});
