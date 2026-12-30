// The user's OK before merge when it also named the steps after it (close-one-question; spec: change-close "Earlier OK
// counts at close"). One file per change in the git folder, so every worktree shares it and it can't be committed: a
// file in the repo could give an OK in the user's name. close.mjs decides whether it still counts. Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { locate } from './locate.mjs';

const NAME = /^[a-z0-9][a-z0-9-]*$/;

function inGit(dir, name) {
  const r = spawnSync(locate('git')?.path ?? 'git', ['rev-parse', '--git-common-dir'], { cwd: dir, encoding: 'utf8' });
  return r.status === 0 ? path.join(path.resolve(dir, r.stdout.trim()), name) : null;
}
const fileOf = (dir, change) => (NAME.test(String(change ?? '')) ? inGit(dir, `kit-close-ok-${change}.json`) : null);

/** { code, keys, leftOut, date } or null. */
export function readAgreement(dir, change) {
  try {
    const a = JSON.parse(fs.readFileSync(fileOf(dir, change), 'utf8'));
    return a && typeof a.code === 'string' && Array.isArray(a.keys) && Array.isArray(a.leftOut) ? a : null;
  } catch { return null; }
}

export function writeAgreement(dir, change, data) {
  const f = fileOf(dir, change);
  if (!f) throw new Error('the OK can\'t be saved for close: this folder isn\'t in a git repository');
  fs.writeFileSync(f, JSON.stringify(data, null, 2) + '\n');
}

/** true when there was one, false when there wasn't, null when the name or the folder can't have one. */
export function dropAgreement(dir, change) {
  const f = fileOf(dir, change);
  if (!f) return null;
  const had = fs.existsSync(f);
  fs.rmSync(f, { force: true });
  return had;
}

// The PRDs and milestones the user left out when a change was closed, one "<archived folder> <key>" per line, so a later
// close doesn't ask about them again. The dated folder tells two changes with one name apart.
export function readLeftOut(dir, folder) {
  try { return fs.readFileSync(inGit(dir, 'kit-close-left-out'), 'utf8').split(/\r?\n/).filter(l => l.startsWith(`${folder} `)).map(l => l.slice(folder.length + 1)); } catch { return []; }
}
export function rememberLeftOut(dir, folder, keys) {
  const f = inGit(dir, 'kit-close-left-out'), had = readLeftOut(dir, folder), add = keys.filter(k => !had.includes(k) && !/[\r\n]/.test(k));
  if (f && add.length) fs.appendFileSync(f, add.map(k => `${folder} ${k}\n`).join(''));
}
