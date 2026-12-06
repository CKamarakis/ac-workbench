// /kit:close: the facts and git checks for finishing an archived change (kit-close design D4-D6; spec: change-close).
// The skill runs the steps; this script says what applies, what's already done and what can't run, at no token cost.
// It never changes anything: no commit, merge, push or removal happens here. Zero dependencies.
// Usage: node close.mjs <command> --dir <project> [--json]
//   facts [--change <name>] [--push-to <branch>]          the archived change (named, or archived last) and what close can do
//   summary --change <name> [--push-to <branch>] [--roadmap "<M5 T3>"] [--docs] [--report]   the end summary, from the git state now
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findChange } from './report.mjs';
import { readState, result } from './verify.mjs';
import { knowledgeDir } from './knowledge.mjs';
import { parseRoadmap } from './roadmap.mjs';

const DATED = /^(\d{4}-\d{2}-\d{2})-(.+)$/;
const BRANCH = /^[A-Za-z0-9._/-]+$/;
const posix = p => p.split(path.sep).join('/');
const git = (dir, args) => { const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' }); return r.status === 0 ? r.stdout.replace(/\s+$/, '') : null; }; // leading spaces are status columns
const ok = (dir, args) => spawnSync('git', args, { cwd: dir, encoding: 'utf8' }).status === 0;
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

/** Worktrees as { path, branch } (branch without refs/heads/, null when detached); the first is the main checkout. */
export function worktrees(dir) {
  const out = git(dir, ['worktree', 'list', '--porcelain']);
  if (out == null) return [];
  return out.split(/\r?\n\r?\n/).map(b => {
    const p = /^worktree (.+)$/m.exec(b)?.[1];
    const br = /^branch refs\/heads\/(.+)$/m.exec(b)?.[1] ?? null;
    return p ? { path: path.resolve(p), branch: br } : null;
  }).filter(Boolean);
}

/** The archived change folder named last: the newest date, then the most recent commit (or file time) on the folder. */
export function lastArchived(dir) {
  const root = path.join(dir, 'openspec', 'changes', 'archive');
  let names = [];
  try { names = fs.readdirSync(root, { withFileTypes: true }).filter(e => e.isDirectory() && DATED.test(e.name)).map(e => e.name); } catch { /* none */ }
  if (!names.length) return null;
  const when = n => Number(git(dir, ['log', '-1', '--format=%ct', '--', `openspec/changes/archive/${n}`]) || 0) || fs.statSync(path.join(root, n)).mtimeMs / 1000;
  return names.map(n => ({ n, d: DATED.exec(n)[1], t: when(n) })).sort((a, b) => b.d.localeCompare(a.d) || b.t - a.t)[0].n;
}

/** `.claude/kit.json` of this folder, else of the main checkout (a worktree's stamp may not be committed; design D6). */
function kitJson(dir, main) {
  return readJson(path.join(dir, '.claude', 'kit.json')) ?? (main ? readJson(path.join(main, '.claude', 'kit.json')) : null) ?? {};
}

/** Where the push goes (design D5): the branch named in the request, then close.push_to, then the upstream of `branch`. */
export function pushTarget(dir, { branch, named, kit }) {
  const remotes = (git(dir, ['remote']) ?? '').split(/\r?\n/).filter(Boolean);
  const configured = typeof kit?.close?.push_to === 'string' && kit.close.push_to.trim() ? kit.close.push_to.trim() : null;
  const want = named || configured;
  const source = named ? 'request' : configured ? 'kit.json' : 'upstream';
  if (want && !BRANCH.test(want)) return { target: null, source, reason: `"${want}" isn't a branch name` };
  if (!remotes.length) return { target: want ?? null, source, remote: null, reason: 'no remote' };
  const local = want ?? branch;
  if (!local) return { target: null, source, remote: null, reason: 'no current branch (detached HEAD)' };
  const up = git(dir, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', `${local}@{upstream}`]);
  const upRemote = up && remotes.find(r => up.startsWith(`${r}/`));
  if (!want && !upRemote) return { target: null, source, remote: null, reason: `${local} has no upstream` };
  const remote = upRemote ?? (remotes.includes('origin') ? 'origin' : remotes[0]);
  if (!ok(dir, ['rev-parse', '--verify', '--quiet', `refs/heads/${local}`])) return { target: local, source, remote, reason: `no local branch ${local}` };
  const remoteBranch = upRemote ? up.slice(upRemote.length + 1) : local;
  const known = ok(dir, ['rev-parse', '--verify', '--quiet', `refs/remotes/${remote}/${remoteBranch}`]);
  const ahead = known ? Number(git(dir, ['rev-list', '--count', `${remote}/${remoteBranch}..${local}`]) ?? 0) : null;
  return { target: local, source, remote, remoteBranch, ahead, reason: null };
}

/** Uncommitted paths (repo-relative), split into the close's own (the change, specs, roadmap, docs, reports) and others. */
function uncommitted(top, project, c, kdir) {
  const out = git(top, ['status', '--porcelain', '-uall']) ?? '';
  const pre = posix(path.relative(top, project));
  const at = p => (pre ? `${pre}/${p}` : p);
  const k = posix(path.relative(top, kdir));
  const mine = [`openspec/changes/${c.change}/`, `openspec/changes/archive/${c.folder}/`, 'openspec/specs/'].map(at)
    .concat([`${k}/roadmaps/`, `${k}/docs/`, `${k}/reports/`]);
  const own = [], other = [];
  for (const line of out.split(/\r?\n/).filter(Boolean)) {
    let p = line.slice(3).replace(/^"|"$/g, '');
    if (p.includes(' -> ')) p = p.split(' -> ')[1];
    (mine.some(m => p.startsWith(m)) ? own : other).push(p);
  }
  return { own, other };
}

/** Everything close needs to know before it writes anything (spec: change-close). */
export function facts({ dir, change, pushTo }) {
  dir = path.resolve(dir);
  const name = change || lastArchived(dir);
  if (!name) throw new Error('no archived change found: run /openspec-archive-change first');
  const c = findChange(dir, name);
  const base = { change: c.change, folder: c.folder, rel: c.rel, archived: c.archived, named: !!change };
  if (!c.archived) return { ...base, stop: `${c.change} isn't archived yet: run /openspec-archive-change first` };

  const top = git(dir, ['rev-parse', '--show-toplevel']);
  if (top == null) return { ...base, stop: 'this folder isn\'t in a git repository' };
  const wts = worktrees(dir);
  const main = wts[0]?.path ?? path.resolve(top);
  const here = path.resolve(top);
  const branch = git(dir, ['symbolic-ref', '--short', '-q', 'HEAD']);
  const kit = kitJson(dir, main);

  const vState = readState(path.join(c.path, 'verify.md'));
  const verify = vState && Array.isArray(vState.items) ? result({ ...vState, overrides: vState.overrides ?? [] }) : (fs.existsSync(path.join(c.path, 'verify.md')) ? 'unreadable' : 'missing');

  // The change's worktree: its wt/<change> branch, or the .claude/worktrees/<change> folder.
  const wt = wts.slice(1).find(w => w.branch === `wt/${c.change}` || posix(w.path).endsWith(`/.claude/worktrees/${c.change}`)) ?? null;
  const into = wt ? wts[0]?.branch ?? null : null;
  let merge = null;
  if (wt && wt.branch && into) {
    const merged = ok(dir, ['merge-base', '--is-ancestor', wt.branch, into]);
    const ff = merged || ok(dir, ['merge-base', '--is-ancestor', into, wt.branch]);
    merge = { from: wt.branch, into, merged, ff };
  }
  // What gets pushed is the branch the work ends up on: the base after a merge back, else the current branch.
  const pushBranch = merge ? merge.into : branch;
  const push = pushTarget(dir, { branch: pushBranch, named: pushTo, kit });

  const kdir = knowledgeDir(dir);
  const rm = parseRoadmap(kdir);
  const roadmap = rm.exists ? {
    exists: true,
    linked: rm.milestones.filter(m => (m.links.changes ?? []).some(l => l === c.change || l === c.folder))
      .map(m => ({ id: m.id, file: m.file, open: m.tasks.filter(t => !t.done && !t.dropped).map(t => ({ n: t.n, text: t.text })) })),
  } : { exists: false, linked: [] };
  const files = uncommitted(here, dir, c, kdir);

  const reportKept = fs.existsSync(path.join(c.path, 'report.md'));
  // What's left (decision D4: a second close does only what's left).
  const left = [];
  if (files.own.length) left.push('commit');
  if (merge && !merge.merged) left.push('merge');
  if (push.target && push.remote && !push.reason && (push.ahead == null || push.ahead > 0 || (merge && !merge.merged))) left.push('push');
  if (wt) left.push('worktree');
  const blocked = [];
  if (!['pass', 'overridden'].includes(verify)) blocked.push(`verify is ${verify}: nothing leaves the machine until /kit:verify passes`);
  if (merge && !merge.ff) blocked.push(`${merge.into} has commits ${merge.from} doesn't: merge ${merge.into} into ${merge.from} first (the merge back is fast-forward only)`);
  if (wt && !merge) blocked.push(`the worktree ${posix(wt.path)} has no branch to merge (detached), or the main checkout has none`);

  return {
    ...base,
    stop: null,
    verify,
    branch,
    inWorktree: here !== main,
    mainCheckout: posix(main),
    worktree: wt ? { path: posix(wt.path), branch: wt.branch } : null,
    merge,
    push,
    roadmap,
    docs: fs.existsSync(path.join(kdir, 'docs')) ? posix(path.relative(dir, path.join(kdir, 'docs', 'index.html'))) : null,
    report: reportKept ? `${c.rel}/report.md` : null,
    reports: kit.reports ?? null,
    uncommitted: files,
    left,
    blocked,
  };
}

/** The question close asks once (spec: change-close "One question before anything leaves the machine"); null when nothing is outward. */
export function question(f) {
  // A verify that didn't pass stops everything outward; a merge that can't fast-forward stops the merge and the
  // worktree removal, not the push (spec: change-close "Checks before the commit").
  if (!['pass', 'overridden'].includes(f.verify)) return null;
  const mergeable = !f.merge || f.merge.ff;
  const parts = [];
  if (f.left.includes('merge') && mergeable) parts.push(`merge ${f.merge.from} into ${f.merge.into}`);
  if (f.left.includes('push')) parts.push(`push ${f.push.target} to ${f.push.remote}${f.push.remoteBranch && f.push.remoteBranch !== f.push.target ? `/${f.push.remoteBranch}` : ''}`);
  if (f.left.includes('worktree') && mergeable && f.merge) parts.push('remove the worktree');
  if (!parts.length) return null;
  const s = parts.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '?';
}

function factsText(f) {
  if (f.stop) return `stop: ${f.stop}`;
  const q = question(f);
  return [
    `change: ${f.change} (${f.folder})${f.named ? '' : ' - archived last'}`,
    `verify: ${f.verify}`,
    `branch: ${f.branch ?? '(detached)'}${f.inWorktree ? ` (worktree; main checkout ${f.mainCheckout})` : ''}`,
    `worktree: ${f.worktree ? `${f.worktree.path} (${f.worktree.branch ?? 'detached'})` : 'none'}`,
    `merge: ${f.merge ? `${f.merge.from} -> ${f.merge.into}: ${f.merge.merged ? 'already merged' : f.merge.ff ? 'can fast-forward' : 'CAN\'T fast-forward'}` : 'none'}`,
    `push: ${f.push.target && !f.push.reason ? `${f.push.target} -> ${f.push.remote}/${f.push.remoteBranch} (from ${f.push.source}; ${f.push.ahead == null ? 'new on the remote' : `${f.push.ahead} commit(s) ahead`})` : `none (${f.push.reason})`}`,
    `roadmap: ${f.roadmap.exists ? (f.roadmap.linked.length ? f.roadmap.linked.map(m => `${m.id} (${m.open.length} open task(s))`).join(', ') : 'no milestone links this change') : 'none'}`,
    `docs page: ${f.docs ?? 'none (no living docs)'}`,
    `report: ${f.report ?? 'not kept'}${f.reports ? ` (reports: ${f.reports})` : ''}`,
    `uncommitted: ${f.uncommitted.own.length} for this close${f.uncommitted.other.length ? `; others, left out: ${f.uncommitted.other.join(', ')}` : ''}`,
    `left: ${f.left.join(', ') || 'nothing'}`,
    ...f.blocked.map(b => `blocked: ${b}`),
    `question: ${q ?? 'none (nothing outward to ask)'}`,
  ].join('\n');
}

/** The end summary (spec: change-close "Close summary"), read from the git state now, plus what the skill says it did. */
export function summary({ dir, change, pushTo, roadmap, docs, report }) {
  const f = facts({ dir, change, pushTo });
  if (f.stop) return [`stop: ${f.stop}`];
  const head = git(dir, ['log', '-1', '--format=%h %s', f.merge?.merged ? f.merge.into : 'HEAD']);
  const L = [`Closed ${f.change}.`, `- Commit: ${head ?? 'none'}`];
  L.push(`- Roadmap: ${roadmap ? `ticked ${roadmap}` : f.roadmap.exists ? 'not changed' : 'none in this project'}`);
  L.push(`- Docs page: ${docs && f.docs ? `rebuilt (${f.docs})` : f.docs ? 'not rebuilt' : 'none in this project'}`);
  L.push(`- Report: ${f.report ? `kept (${f.report})` : report === false ? 'skipped' : 'none'}`);
  if (f.merge) L.push(`- Merge: ${f.merge.merged ? `${f.merge.from} is in ${f.merge.into}` : `not merged: git merge --ff-only ${f.merge.from} (in ${f.mainCheckout})`}`);
  if (f.push.target && !f.push.reason) L.push(`- Push: ${f.push.ahead === 0 ? `${f.push.target} is on ${f.push.remote}` : `not pushed: git push ${f.push.remote} ${f.push.target}`}`);
  else L.push(`- Push: not pushed (${f.push.reason})`);
  if (f.worktree) L.push(`- Worktree: still there (${f.worktree.path}): git worktree remove ${f.worktree.path} and git branch -d ${f.worktree.branch}`);
  else L.push('- Worktree: none left');
  if (f.uncommitted.other.length) L.push(`- Still uncommitted (not part of this close): ${f.uncommitted.other.join(', ')}`);
  if (f.uncommitted.own.length) L.push(`- Still uncommitted from this close: ${f.uncommitted.own.join(', ')}`);
  L.push('Next: /kit:next');
  return L;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const dir = path.resolve(opt('--dir') ?? '.');
  const json = args.includes('--json');
  try {
    if (args[0] === 'facts') {
      const f = facts({ dir, change: opt('--change'), pushTo: opt('--push-to') });
      console.log(json ? JSON.stringify({ ...f, question: f.stop ? null : question(f) }, null, 2) : factsText(f));
    } else if (args[0] === 'summary') {
      for (const l of summary({ dir, change: opt('--change'), pushTo: opt('--push-to'), roadmap: opt('--roadmap'), docs: args.includes('--docs'), report: args.includes('--no-report') ? false : undefined })) console.log(l);
    } else throw new Error('usage: close.mjs <facts|summary> --dir <project> [--change <name>] [--push-to <branch>] [--json]');
  } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 1; }
}
