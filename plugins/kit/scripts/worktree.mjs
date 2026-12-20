// Build worktrees: set one up and remove it safely on Windows (smooth-worktrees design D1-D5; spec: worktrees).
// Zero dependencies.
// Usage: node worktree.mjs <command> --dir <folder> [--json]
//   add    --change <name>             create .claude/worktrees/<name> on branch wt/<name>, then set it up
//   setup                              set up the worktree at --dir: node_modules (link or install), .env* files,
//                                      next typegen, .kit-tmp/ for review diffs
//   remove (--change <name> | --path <worktree>)
//                                      remove a clean worktree and its merged branch, never forced
// Exit codes: 0 ok, 1 refused or error.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { locate } from './locate.mjs';

let gitPath; // git through locate: on Windows it may not be on the agent's PATH
const gitBin = () => (gitPath ??= locate('git')?.path ?? 'git');
const git = (dir, args) => spawnSync(gitBin(), args, { cwd: dir, encoding: 'utf8' });
const out = r => (r.stdout ?? '').replace(/\s+$/, '');
const err = r => (r.stderr || r.stdout || r.error?.message || '').trim().split(/\r?\n/).slice(-3).join(' ');
const posix = p => p.split(path.sep).join('/');
const NAME = /^[a-z0-9][a-z0-9-]*$/;
const KIT_TMP = '.kit-tmp';
const LOCKS = [
  ['package-lock.json', 'npm', ['ci']],
  ['pnpm-lock.yaml', 'pnpm', ['install', '--frozen-lockfile']],
  ['yarn.lock', 'yarn', ['install', '--frozen-lockfile']],
  ['bun.lock', 'bun', ['install', '--frozen-lockfile']],
  ['bun.lockb', 'bun', ['install', '--frozen-lockfile']],
];
const BUILD_DIRS = ['.next'];

/** Runs a package tool in a folder. On Windows npm, npx, pnpm and yarn are .cmd files, so a shell starts them. */
export function runTool(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', shell: process.platform === 'win32' });
  return { ok: r.status === 0, error: r.status === 0 ? null : err(r) || `exit ${r.status}` };
}

/** Worktrees as { path, branch }; the first is the main checkout. */
export function worktrees(dir) {
  const r = git(dir, ['worktree', 'list', '--porcelain']);
  if (r.status !== 0) return [];
  return out(r).split(/\r?\n\r?\n/).map(b => {
    const p = /^worktree (.+)$/m.exec(b)?.[1];
    return p ? { path: path.resolve(p), branch: /^branch refs\/heads\/(.+)$/m.exec(b)?.[1] ?? null, locked: /^locked\b/m.test(b) } : null;
  }).filter(Boolean);
}

const same = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
const inside = (p, root) => { const r = path.relative(path.resolve(root), path.resolve(p)); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
const isLink = p => { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } };
const exists = p => { try { fs.lstatSync(p); return true; } catch { return false; } };
const readJson = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
// Line endings ignored: git may check a lockfile out with CRLF in a worktree while the main checkout has LF.
const lockText = p => { try { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); } catch { return null; } };

/** Why the main checkout's node_modules can't be shared, or null. Workspaces keep packages in each package's own
 *  node_modules, which a root link misses. Prisma writes its generated client into node_modules, which would change
 *  the main checkout's. */
function shareBlocker(wt) {
  const pkg = readJson(path.join(wt, 'package.json')) ?? {};
  if (pkg.workspaces || fs.existsSync(path.join(wt, 'pnpm-workspace.yaml'))) return 'a workspace project';
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (deps.prisma || deps['@prisma/client']) return 'Prisma writes its client into node_modules';
  return null;
}

/** node_modules: linked to the main checkout's when the lockfile matches, otherwise installed (design D1). */
function dependencies(wt, main, run) {
  if (!fs.existsSync(path.join(wt, 'package.json'))) return { step: 'dependencies', status: 'skipped', note: 'no package.json' };
  const nm = path.join(wt, 'node_modules');
  if (exists(nm)) return { step: 'dependencies', status: 'present', note: 'node_modules already there' };
  const lock = LOCKS.find(([f]) => fs.existsSync(path.join(wt, f)));
  // No lockfile: an install would write a new one into the worktree, and remove would then refuse it.
  if (!lock) return { step: 'dependencies', status: 'skipped', note: 'no lockfile: install the packages yourself if the build needs them' };
  const mainNm = path.join(main, 'node_modules');
  const why = shareBlocker(wt);
  if (!why && fs.existsSync(mainNm)) {
    const a = lockText(path.join(wt, lock[0])), b = lockText(path.join(main, lock[0]));
    if (a != null && a === b) {
      fs.symlinkSync(mainNm, nm, process.platform === 'win32' ? 'junction' : 'dir');
      return { step: 'dependencies', status: 'linked', note: `node_modules linked to ${posix(mainNm)} (same ${lock[0]}). Install for real before adding a dependency.` };
    }
  }
  const [cmd, args] = [lock[1], lock[2]];
  const r = run(cmd, args, wt);
  return r.ok
    ? { step: 'dependencies', status: 'installed', note: `${cmd} ${args.join(' ')}${why ? ` (not linked: ${why})` : ''}` }
    : { step: 'dependencies', status: 'failed', note: `${cmd} ${args.join(' ')}: ${r.error}` };
}

/** The main checkout's gitignored .env* files the worktree lacks, copied and never overwritten (design D2). */
function envFiles(wt, main) {
  let names = [];
  try { names = fs.readdirSync(main, { withFileTypes: true }).filter(e => e.isFile() && /^\.env/.test(e.name)).map(e => e.name); } catch { /* none */ }
  const copied = [];
  for (const n of names) {
    if (exists(path.join(wt, n))) continue;
    if (git(main, ['check-ignore', '-q', '--', n]).status !== 0) continue; // tracked or not ignored: the checkout has it
    fs.copyFileSync(path.join(main, n), path.join(wt, n));
    copied.push(n);
  }
  return { step: 'env files', status: copied.length ? 'copied' : 'skipped', note: copied.length ? copied.join(', ') : 'none to copy' };
}

/** next typegen in a Next.js project; a failure is reported, never fatal (design D3). */
function typegen(wt, run) {
  const pkg = readJson(path.join(wt, 'package.json'));
  if (!pkg?.dependencies?.next && !pkg?.devDependencies?.next) return { step: 'types', status: 'skipped', note: 'not a Next.js project' };
  const r = run('npx', ['--no-install', 'next', 'typegen'], wt);
  return r.ok ? { step: 'types', status: 'done', note: 'next typegen' } : { step: 'types', status: 'failed', note: `next typegen: ${r.error}` };
}

/** .kit-tmp/ with a .gitignore of *, for review diffs that are never committed (design D4). */
function kitTmp(wt) {
  const d = path.join(wt, KIT_TMP);
  fs.mkdirSync(d, { recursive: true });
  const gi = path.join(d, '.gitignore');
  if (!fs.existsSync(gi)) fs.writeFileSync(gi, '*\n');
  return { step: 'review folder', status: 'ready', note: posix(d) };
}

/** Sets up an existing worktree. Refuses the main checkout. */
export function setup({ dir, run = runTool }) {
  const wt = path.resolve(dir);
  const list = worktrees(wt);
  if (!list.length) return { ok: false, error: `${posix(wt)} is not in a git repository` };
  const main = list[0].path;
  const here = list.find(w => same(w.path, wt));
  if (!here) return { ok: false, error: `${posix(wt)} is not the root of a worktree` };
  if (same(main, wt)) return { ok: false, error: 'this is the main checkout, not a worktree' };
  const steps = [dependencies(wt, main, run), envFiles(wt, main), typegen(wt, run), kitTmp(wt)];
  return { ok: true, path: posix(wt), branch: here.branch, main: posix(main), steps };
}

/** Creates .claude/worktrees/<change> on branch wt/<change> from the current branch, then sets it up. */
export function add({ dir, change, run = runTool }) {
  if (!NAME.test(change ?? '')) return { ok: false, error: '--change needs a change name (lowercase letters, digits and dashes)' };
  // Under the main checkout even when run from another worktree, branched from the current HEAD.
  const main = worktrees(dir)[0]?.path;
  if (!main) return { ok: false, error: `${posix(path.resolve(dir))} is not in a git repository` };
  const wt = path.join(main, '.claude', 'worktrees', change);
  const r = git(dir, ['worktree', 'add', wt, '-b', `wt/${change}`, 'HEAD']);
  if (r.status !== 0) return { ok: false, error: `git worktree add failed: ${err(r)}` };
  return setup({ dir: wt, run });
}

/** Deletes a folder with Node (long Windows paths, retries). Returns null or the error. */
function rm(p) {
  try { fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); return null; } catch (e) { return e; }
}
const locked = e => `${e.code ?? 'error'} on ${posix(e.path ?? '')}. A running dev server, test run or terminal in that folder may hold it: close it and run remove again.`;

/** A worktree git already dropped from its list but couldn't delete ("Filename too long"): only the folder
 *  .claude/worktrees/<change>. Git deletes its `.git` file before it fails and keeps the branch wt/<change>: a folder
 *  without both marks is refused, never deleted. Its folder and merged branch are removed, a node_modules link as a link only. */
function leftover({ main, change, cwd }) {
  const p = NAME.test(change ?? '') ? path.join(main, '.claude', 'worktrees', change) : null;
  if (!p || !fs.existsSync(p)) return { ok: false, error: `no worktree found for ${change ?? '(nothing named)'}` };
  if (inside(cwd, p)) return { ok: false, error: `this session is inside ${posix(p)}. Run ExitWorktree first, then remove it.` };
  if (exists(path.join(p, '.git'))) return { ok: false, error: `${posix(p)} still has a .git file but git doesn't list it as a worktree. Nothing was removed: check the folder (git worktree repair may fix it).` };
  if (git(main, ['rev-parse', '--verify', '--quiet', `refs/heads/wt/${change}`]).status !== 0) return { ok: false, error: `${posix(p)} isn't a worktree git left behind (no branch wt/${change}). Nothing was removed: check the folder by hand.` };
  const done = [];
  const nm = path.join(p, 'node_modules');
  if (isLink(nm)) { try { fs.unlinkSync(nm); } catch (e) { return { ok: false, error: `couldn't remove the node_modules link: ${e.message}` }; } done.push('node_modules link'); }
  if (isLink(nm)) return { ok: false, error: 'the node_modules link is still there; nothing else was removed' };
  const e = rm(p);
  if (e) return { ok: false, error: `the leftover folder is still there: ${locked(e)}`, done };
  done.push('leftover folder');
  git(main, ['worktree', 'prune']);
  return { ok: true, path: posix(p), done, branch: deleteBranch(main, `wt/${change}`) };
}

function deleteBranch(main, name) {
  if (git(main, ['rev-parse', '--verify', '--quiet', `refs/heads/${name}`]).status !== 0) return null;
  const b = git(main, ['branch', '-d', name]);
  return b.status === 0 ? { name, removed: true } : { name, removed: false, note: `kept: ${err(b)}` };
}

/** Removes a clean worktree and its merged branch, never forced (design D5). */
export function remove({ dir, change, path: wtPath, cwd = process.cwd() }) {
  const list = worktrees(dir);
  if (!list.length) return { ok: false, error: `${posix(path.resolve(dir))} is not in a git repository` };
  const main = list[0].path;
  const wt = wtPath
    ? list.find(w => same(w.path, path.resolve(dir, wtPath)))
    : list.slice(1).find(w => w.branch === `wt/${change}` || posix(w.path).endsWith(`/.claude/worktrees/${change}`));
  // A --path under .claude/worktrees/ names its change, so a leftover can be found from the path too.
  const rel = wtPath ? path.relative(path.join(main, '.claude', 'worktrees'), path.resolve(dir, wtPath)) : null;
  if (!wt) return leftover({ main, change: change ?? (rel && NAME.test(rel) ? rel : undefined), cwd });
  if (same(wt.path, main)) return { ok: false, error: 'that is the main checkout, not a worktree' };
  if (inside(cwd, wt.path)) return { ok: false, error: `this session is inside ${posix(wt.path)}. Run ExitWorktree first (or work from the main checkout), then remove it.` };
  // git refuses a locked worktree without --force: say so before anything is deleted.
  if (wt.locked) return { ok: false, error: `${posix(wt.path)} is locked (git worktree lock). Nothing was removed: unlock it with git worktree unlock if it's no longer in use.` };
  const st = git(wt.path, ['status', '--porcelain', '--untracked-files=all']);
  if (st.status !== 0) return { ok: false, error: `git status failed in ${posix(wt.path)}: ${err(st)}` };
  const nm = path.join(wt.path, 'node_modules');
  // A `node_modules/` ignore rule doesn't match a symlink (macOS, Linux), so setup's own link may show as untracked.
  const dirty = out(st).split(/\r?\n/).filter(Boolean).map(l => l.slice(3)).filter(f => !(f.replace(/\/$/, '') === 'node_modules' && isLink(nm)));
  if (dirty.length) return { ok: false, error: `not removed: uncommitted or untracked files in ${posix(wt.path)}: ${dirty.slice(0, 10).join(', ')}${dirty.length > 10 ? ` and ${dirty.length - 10} more` : ''}`, files: dirty };

  const done = [];
  // A linked node_modules goes as a link only: a recursive delete must never reach the main checkout's packages.
  if (isLink(nm)) {
    try { fs.unlinkSync(nm); } catch (e) { return { ok: false, error: `couldn't remove the node_modules link: ${e.message}` }; }
    if (exists(nm)) return { ok: false, error: 'the node_modules link is still there; nothing else was removed' };
    done.push('node_modules link');
  }
  for (const b of [...BUILD_DIRS, ...(exists(nm) ? ['node_modules'] : [])]) {
    const p = path.join(wt.path, b);
    if (!exists(p)) continue;
    const e = rm(p);
    if (e) return { ok: false, error: `couldn't delete ${b}: ${locked(e)}`, done };
    done.push(b);
  }
  const r = git(main, ['worktree', 'remove', wt.path]);
  if (r.status !== 0) {
    // Git may drop the worktree from its list and still fail to delete the folder (long paths): finish with Node.
    if (worktrees(main).some(w => same(w.path, wt.path))) return { ok: false, error: `git worktree remove failed: ${err(r)}`, done };
    if (isLink(nm)) return { ok: false, error: 'a node_modules link came back; nothing else was removed', done };
    const e = rm(wt.path);
    if (e) return { ok: false, error: `git dropped the worktree but its folder is left: ${locked(e)}`, done };
  }
  if (exists(wt.path)) { const e = rm(wt.path); if (e) return { ok: false, error: `the folder is left: ${locked(e)}`, done }; }
  done.push('worktree');
  return { ok: true, path: posix(wt.path), done, branch: wt.branch ? deleteBranch(main, wt.branch) : null };
}

function format(cmd, r) {
  if (!r.ok) return `refused: ${r.error}${r.done?.length ? `\nalready removed: ${r.done.join(', ')}` : ''}`;
  if (cmd === 'remove') {
    const b = r.branch ? (r.branch.removed ? `branch ${r.branch.name} deleted` : `branch ${r.branch.name} ${r.branch.note.includes('not fully merged') ? 'kept: it is not merged' : r.branch.note}`) : 'no branch (detached)';
    return [`removed ${r.path} (${r.done.join(', ')})`, b].join('\n');
  }
  return [`worktree: ${r.path}${r.branch ? ` (branch ${r.branch})` : ''}`, ...r.steps.map(s => `  ${s.step.padEnd(14)} ${s.status.padEnd(9)} ${s.note}`)].join('\n');
}

function parseArgs(argv) {
  const o = { cmd: argv[0], dir: '.', json: false };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') o.json = true;
    else if (a === '--dir') o.dir = argv[++i];
    else if (a === '--change') o.change = argv[++i];
    else if (a === '--path') o.path = argv[++i];
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const o = parseArgs(process.argv.slice(2));
    const fn = { add, setup, remove }[o.cmd];
    if (!fn) throw new Error('usage: worktree.mjs add --change <name> | setup | remove (--change <name> | --path <worktree>) [--dir <folder>] [--json]');
    const r = fn(o);
    process.stdout.write((o.json ? JSON.stringify(r, null, 2) : format(o.cmd, r)) + '\n');
    process.exit(r.ok ? 0 : 1);
  } catch (e) {
    process.stderr.write(`error: ${e.message}\n`);
    process.exit(1);
  }
}
