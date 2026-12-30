// /kit:close: the facts and git checks for finishing a piece of work (kit-close design D4-D6, D10; spec: change-close).
// The skill runs the steps. This script says what applies, what's already done and what the flow skipped, at no token
// cost. No commit, merge, push or removal happens here. It writes only what the user answered: not-now, the OK before merge
// (ok), and the PRD and milestone the yes named (mark). Zero dependencies.
// Usage: node close.mjs <command> --dir <project> [--json]
//   facts [--change <name>] [--push-to <branch>]   the change (named, archived last, or the only active one) and what close can do
//   summary [--change <name>] [--push-to <branch>] [--roadmap "<M5 T3>"] [--docs] [--no-report] [--merged <branch>] [--removed <path>]
//                                                  the end summary, from the git state now plus what the skill did
//                                                  [--ci] adds the CI result of the pushed commit, a failure first
//   not-now --change <name>                        remembers a no to closing an archived change, so nobody asks again
//   ok --change <name> --id <id> [--leave-out prd,milestone] [--push-to <branch>] [--note <t>]
//                                                  records the OK before merge for the okQuestion the facts printed
//   take-back --change <name>                      the user took back that OK: close asks its own question again
//   mark --change <name> [--leave-out prd,milestone]   after the yes: the PRD to Shipped, the milestone to done
//   ci [--commit <sha>] [--remote <name>]          read-only: the CI runs of a pushed commit on GitHub (faster-verify D8)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findChange, localIgnore } from './report.mjs';
import { localIgnore as healthIgnore } from './health.mjs';
import { readState, result, codeTree, setOk, clearOk } from './verify.mjs';
import { readDecisions } from './decisions.mjs';
import { knowledgeDir, knowledgeRel, listKnowledge, prdLink, setField, today } from './knowledge.mjs';
import { parseRoadmap, setStatus } from './roadmap.mjs';
import { readAgreement, writeAgreement, dropAgreement, readLeftOut, rememberLeftOut } from './agreement.mjs';
import { closeFacts as pictureFacts } from './visual.mjs';
import { locate } from './locate.mjs';
import { waiters, isMerged, otherChanges } from './sessions.mjs';
let gitPath; // git through locate: on Windows it may not be on the agent's PATH
const gitBin = () => (gitPath ??= locate('git')?.path ?? 'git');

// Change names are kebab-case. Any other folder name is ignored: the name ends up in commands the agent runs (verify S1).
const DATED = /^(\d{4}-\d{2}-\d{2})-([a-z0-9][a-z0-9-]*)$/;
const BRANCH = /^(?!-)[A-Za-z0-9._/-]+$/; // no leading "-": never read as a git option (security review S1)
const PASSED = ['pass', 'overridden'];
const WORKING_PICTURES = /(^|\/)openspec\/changes\/(archive\/)?[^/]+\/visual\//;
const posix = p => p.split(path.sep).join('/');
const git = (dir, args) => { const r = spawnSync(gitBin(), args, { cwd: dir, encoding: 'utf8' }); return r.status === 0 ? r.stdout.replace(/\s+$/, '') : null; }; // leading spaces are status columns
/** The real path, so a project opened through a link or a Windows short path compares with git's paths. */
const real = dir => { try { return fs.realpathSync.native(path.resolve(dir)); } catch { return path.resolve(dir); } };
const ok = (dir, args) => spawnSync(gitBin(), args, { cwd: dir, encoding: 'utf8' }).status === 0;
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const dirs = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };

/** Worktrees as { path, branch } (branch without refs/heads/, null when detached). The first is the main checkout. */
export function worktrees(dir) {
  const out = git(dir, ['worktree', 'list', '--porcelain']);
  if (out == null) return [];
  return out.split(/\r?\n\r?\n/).map(b => {
    const p = /^worktree (.+)$/m.exec(b)?.[1];
    const br = /^branch refs\/heads\/(.+)$/m.exec(b)?.[1] ?? null;
    return p ? { path: path.resolve(p), branch: br } : null;
  }).filter(Boolean);
}

/** Archived folders as { n, dir }: the one archived last. The newest date first, then an uncommitted one (just archived),
 *  then the most recent commit on the folder, then the file time. Git is asked only about the ones that share the newest
 *  date: next and status run this every time (offer-close-after-archive D9). */
function newestArchive(items) {
  const date = items.map(i => i.n.slice(0, 10)).sort().at(-1);
  const tied = items.filter(i => i.n.startsWith(date));
  if (tied.length < 2) return tied[0] ?? null;
  const rel = n => `openspec/changes/archive/${n}`;
  return tied.map(i => ({ ...i, t: Number(git(i.dir, ['log', '-1', '--format=%ct', '--', rel(i.n)]) || 0) || Infinity, m: fs.statSync(path.join(i.dir, rel(i.n))).mtimeMs }))
    .sort((a, b) => (a.t === b.t ? b.m - a.m : b.t - a.t))[0];
}

/** The archived change folder named last (see newestArchive). */
export function lastArchived(dir) {
  return newestArchive(dirs(path.join(dir, 'openspec', 'changes', 'archive')).filter(n => DATED.test(n)).map(n => ({ n, dir })))?.n ?? null;
}

/** The archived folders in a checkout, optionally only one change's (its name, or the dated folder), oldest first. */
const archivedIn = (dir, name = null) => dirs(path.join(dir, 'openspec', 'changes', 'archive')).filter(n => DATED.test(n) && (!name || n === name || DATED.exec(n)[2] === name)).sort();

/** A change's own worktree is the one named after it: branch wt/<change>, or folder .claude/worktrees/<change>. */
const isOwn = (w, name) => w.branch === `wt/${name}` || posix(w.path).endsWith(`/.claude/worktrees/${name}`);

/** Changes archived in their own worktree that the main checkout doesn't have archived yet: [{ n, dir, wt }]. Only from
 *  the main checkout. next, status and close all use it, so next never offers a close that close can't find. */
function archivedInOwnWorktree(dir) {
  const wts = worktrees(dir).filter(w => fs.existsSync(w.path));
  const top = git(dir, ['rev-parse', '--show-toplevel']);
  if (top == null || wts[0]?.path !== path.resolve(top)) return [];
  const sub = path.relative(path.resolve(top), dir);
  const had = archivedIn(dir);
  return wts.slice(1).flatMap(wt => {
    const root = path.join(wt.path, sub), active = activeChanges(root);
    return archivedIn(root).filter(n => !had.includes(n) && isOwn(wt, DATED.exec(n)[2]) && !active.includes(DATED.exec(n)[2])).map(n => ({ n, dir: root, wt }));
  });
}

/** Active change folders (not the archive). */
function activeChanges(dir) {
  return dirs(path.join(dir, 'openspec', 'changes')).filter(n => n !== 'archive' && /^[a-z0-9][a-z0-9-]*$/.test(n));
}

/** `.claude/kit.json` of this folder, else of the main checkout (a worktree's stamp may not be committed, design D6). */
function kitJson(dir, main) {
  return readJson(path.join(dir, '.claude', 'kit.json')) ?? (main ? readJson(path.join(main, '.claude', 'kit.json')) : null) ?? {};
}

/**
 * The push (design D5, spec: change-close "Push target"). `branch` is what gets pushed: the branch the work ends up on.
 * The remote branch is the one named in the request, else close.push_to, else the upstream of `branch`.
 */
export function pushTarget(dir, { branch, named, kit }) {
  const remotes = (git(dir, ['remote']) ?? '').split(/\r?\n/).filter(Boolean);
  const configured = typeof kit?.close?.push_to === 'string' && kit.close.push_to.trim() ? kit.close.push_to.trim() : null;
  const want = named || configured;
  const source = named ? 'request' : configured ? 'kit.json' : 'upstream';
  const none = reason => ({ branch, target: want ?? null, source, remote: null, reason });
  if (want && !BRANCH.test(want)) return none(`"${want}" isn't a branch name`);
  if (!remotes.length) return none('no remote');
  if (!branch) return none('no current branch (detached HEAD)');
  const up = git(dir, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', `${branch}@{upstream}`]);
  const upRemote = up && remotes.find(r => up.startsWith(`${r}/`));
  if (!want && !upRemote) return none(`${branch} has no upstream`);
  const remote = upRemote ?? (remotes.includes('origin') ? 'origin' : remotes[0]);
  const target = want ?? up.slice(upRemote.length + 1);
  const known = ok(dir, ['rev-parse', '--verify', '--quiet', `refs/remotes/${remote}/${target}`]);
  const ahead = known ? Number(git(dir, ['rev-list', '--count', `${remote}/${target}..${branch}`]) ?? 0) : null;
  return { branch, target, source, remote, ahead, reason: null };
}

/** True when the uncommitted .gitignore change only adds or removes the kit's own lines for reports and health pages (decision D7). */
function kitOnlyIgnore(top, file, project = top) {
  const d = git(top, ['diff', 'HEAD', '--', file]);
  if (d == null) return false;
  const changed = d.split(/\r?\n/).filter(l => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l)).map(l => l.slice(1).trim()).filter(Boolean);
  const kit = [...localIgnore(project), ...healthIgnore(project)];
  return changed.length > 0 && changed.every(l => kit.includes(l));
}

/** Uncommitted paths (repo-relative), split into the close's own (the change, specs, roadmap, docs, reports, kit settings) and others. */
function uncommitted(top, project, c, shipped = []) {
  const out = git(top, ['status', '--porcelain', '-uall']) ?? '';
  const pre = posix(path.relative(top, project));
  const at = p => (pre ? `${pre}/${p}` : p);
  const k = posix(path.relative(top, knowledgeDir(project)));
  // The roadmap, docs page and reports page are all under the stamp's knowledge folder (docs.mjs docsPage).
  const mine = [`${k}/roadmaps/`, `${k}/docs/`, `${k}/reports/`, at('.claude/kit.json')];
  if (c) mine.push(...[`openspec/changes/${c.change}/`, `openspec/changes/archive/${c.folder}/`, 'openspec/specs/'].map(at));
  mine.push(...shipped.map(p => `${k}/${p}`)); // marked by an earlier close that stopped before its commit
  const own = [], other = [];
  for (const line of out.split(/\r?\n/).filter(Boolean)) {
    let p = line.slice(3).replace(/^"|"$/g, '');
    if (p.includes(' -> ')) p = p.split(' -> ')[1];
    // Working pictures of a visual check are never the close's own, even when .gitignore misses them (verify V1).
    const kits = !WORKING_PICTURES.test(p) && (mine.some(m => p === m || p.startsWith(m)) || (p === at('.gitignore') && kitOnlyIgnore(top, p, project)));
    (kits ? own : other).push(p);
  }
  return { own, other };
}

/** Picks the change (spec: change-close "Close runs when the user asks"): named, else archived last, else the only active one. */
function pickChange(dir, change) {
  if (change) return { c: findChange(dir, change), pick: null };
  // An active change archived in a worktree with another name comes before an older one archived here (loose end from the
  // Acme trial). One in its own worktree never gets here: facts() finds it first.
  const wts = worktrees(dir), top = path.resolve(git(dir, ['rev-parse', '--show-toplevel']) ?? dir);
  if (wts[0]?.path === top) {
    const there = (w, n) => { const root = path.join(w.path, path.relative(top, dir)), had = archivedIn(dir, n); return !activeChanges(root).includes(n) && archivedIn(root, n).some(a => !had.includes(a)); };
    const name = activeChanges(dir).find(n => wts.slice(1).some(w => there(w, n)));
    if (name) return { c: findChange(dir, name), pick: null };
  }
  const last = lastArchived(dir);
  if (last) return { c: findChange(dir, last), pick: null };
  const active = activeChanges(dir);
  if (active.length === 1) return { c: findChange(dir, active[0]), pick: null };
  return { c: null, pick: active.length ? active : null };
}

// Titles and paths end up in commands the agent writes, and anyone who can commit to the branch can choose them: a title
// keeps only letters, digits and plain punctuation, and a path with anything else is never offered (reviews of 2.9.0).
const PLAIN = /^[\p{L}\p{N}._/-]+$/u;
const plain = t => String(t ?? '').replace(/[^\p{L}\p{M}\p{N} .,_/:-]/gu, '').replace(/ +/g, ' ').trim().slice(0, 100);

/**
 * The PRD and milestone this change finishes (close-one-question): a PRD that is Building, belongs to this change and has
 * no other active change planned from it, in any checkout; a milestone that links this change, with every task done and no
 * other active change. A parent PRD is built through its parts, so it's never offered. shipped: this change's PRDs that are
 * Shipped already.
 */
function finishes(dir, c, kdir, rm) {
  const own = (() => { try { return prdLink(fs.readFileSync(path.join(c.path, 'proposal.md'), 'utf8'))?.path ?? null; } catch { return null; } })();
  const full = p => `${knowledgeRel(dir)}/${p.path}`;
  const all = fs.existsSync(path.join(kdir, 'prds')) ? listKnowledge(kdir, { updatedOf: () => '' }).prds.filter(p => p.valid && !p.parts?.length && PLAIN.test(p.path) && (p.change ? p.change === c.change : own === full(p))) : [];
  if (!all.length && !rm.exists) return { prds: [], milestones: [], shipped: [] };
  const more = otherChanges(dir, c.change), others = more.map(o => o.name), planned = more.flatMap(o => o.proposals.map(t => prdLink(t)?.path));
  const prds = all.filter(p => p.status === 'Building' && !planned.includes(full(p))).map(p => ({ file: p.path, title: plain(p.label ?? p.title) }));
  const milestones = !rm.exists ? [] : rm.milestones.filter(m => {
    const links = m.links.changes ?? [], kept = m.tasks.filter(t => !t.dropped);
    return !['done', 'dropped'].includes(m.status) && links.some(l => l === c.change || l === c.folder) && kept.length > 0 && kept.every(t => t.done) && !links.some(l => others.includes(l))
      // Two milestones with one ID after a merge: which file the ID means isn't clear, so /kit:roadmap sorts that out first.
      && rm.milestones.filter(x => x.id === m.id).length === 1 && /^[A-Za-z0-9-]+$/.test(m.id) && PLAIN.test(m.file);
  }).map(m => ({ id: m.id, title: plain(m.title) }));
  return { prds, milestones, shipped: all.filter(p => p.status === 'Shipped').map(p => p.path) };
}

/** Everything close needs to know before it writes anything (spec: change-close). */
export function facts({ dir, change, pushTo }) {
  dir = real(dir);
  const top = git(dir, ['rev-parse', '--show-toplevel']);
  if (top == null) return { change: null, stop: 'this folder isn\'t in a git repository' };
  const wts = worktrees(dir);
  const main = wts[0]?.path ?? path.resolve(top);
  const here = path.resolve(top);

  // Archived in its worktree, close run from the main checkout: work on the worktree (spec: "Archived in a worktree").
  // With no name, close takes what next offers: what isn't closed yet (verify C9, C17). A plain name takes the newest archive.
  const open = change ? [] : unclosedAll(dir);
  const want = change ?? (open.find(u => !u.declined) ?? open[0])?.folder;
  const there = want ? archivedInOwnWorktree(dir).filter(x => x.n === want || DATED.exec(x.n)[2] === want) : [];
  const hit = there.length ? newestArchive([...archivedIn(dir, want).map(n => ({ n, dir, wt: null })), ...there]) : null;
  if (hit?.wt) return { ...facts({ dir: hit.dir, change: hit.n, pushTo }), archivedIn: posix(hit.wt.path) };
  const { c, pick } = hit ? { c: findChange(dir, hit.n), pick: null } : pickChange(dir, want);

  const branch = git(dir, ['symbolic-ref', '--short', '-q', 'HEAD']);
  const kit = kitJson(dir, main);

  let verify = null, decisions = [];
  if (c) {
    const vState = readState(path.join(c.path, 'verify.md'));
    verify = vState && Array.isArray(vState.items) ? result({ ...vState, overrides: vState.overrides ?? [] }) : (fs.existsSync(path.join(c.path, 'verify.md')) ? 'unreadable' : 'missing');
    decisions = (readDecisions(path.join(c.path, 'decisions.md'))?.items ?? []).filter(i => i.status === 'open' || i.status === 'later').map(i => ({ id: i.id, text: i.text, status: i.status }));
  }
  // Flow steps the user skipped: asked once, then close goes on if they say so (design D10).
  const skipped = [];
  if (c && !PASSED.includes(verify)) skipped.push({ step: 'verify', why: `verify is ${verify}`, run: `/kit:verify ${c.change}` });
  if (c && !c.archived) skipped.push({ step: 'archive', why: `${c.change} isn't archived`, run: `/openspec-archive-change ${c.change}` });

  // The worktree to merge back: the change's wt/<change> branch or .claude/worktrees/<change> folder, else the one this session is in.
  const name = c?.change;
  const others = wts.slice(1);
  const wt = (name && others.find(w => isOwn(w, name))) || others.find(w => w.path === here) || null;
  const into = wt ? wts[0]?.branch ?? null : null;
  let merge = null;
  if (wt && wt.branch && into) {
    const merged = ok(dir, ['merge-base', '--is-ancestor', wt.branch, into]);
    const ff = merged || ok(dir, ['merge-base', '--is-ancestor', into, wt.branch]);
    merge = { from: wt.branch, into, merged, ff };
  }
  // What gets pushed is the branch the work ends up on: the base after a merge back, else the current branch.
  const push = merge && !merge.ff
    ? { branch: merge.into, target: null, source: null, remote: null, reason: `the merge back can't fast-forward, so ${merge.into} doesn't have the work yet` }
    : pushTarget(dir, { branch: merge ? merge.into : branch, named: pushTo, kit });

  const kdir = knowledgeDir(dir);
  const rm = parseRoadmap(kdir);
  const roadmap = rm.exists ? {
    exists: true,
    linked: c ? rm.milestones.filter(m => (m.links.changes ?? []).some(l => l === c.change || l === c.folder))
      .map(m => ({ id: m.id, file: m.file, open: m.tasks.filter(t => !t.done && !t.dropped).map(t => ({ n: t.n, text: t.text })) })) : [],
  } : { exists: false, linked: [] };
  const done = c ? finishes(dir, c, kdir, rm) : { prds: [], milestones: [], shipped: [] };
  const files = uncommitted(here, dir, c, done.shipped);

  const reportKept = c ? fs.existsSync(path.join(c.path, 'report.md')) : false;
  // Pictures from a visual check (visual-check D6): ask to keep them once, before the commit.
  const pictures = c ? pictureFacts(dir, c.folder) : null;
  // What's left (decision D4: a second close does only what's left).
  const left = [];
  if (pictures?.final && !pictures.asked) left.push('pictures');
  if (files.own.length) left.push('commit');
  if (merge && !merge.merged && merge.ff) left.push('merge');
  if (push.target && push.remote && !push.reason && (push.ahead == null || push.ahead > 0 || (merge && !merge.merged))) left.push('push');
  if (wt && merge?.ff) left.push('worktree');
  const blocked = [];
  if (merge && !merge.ff) blocked.push(`${merge.into} has commits ${merge.from} doesn't. Merge ${merge.into} into ${merge.from} first (the merge back is fast-forward only)`);
  if (wt && !merge) blocked.push(`the worktree ${posix(wt.path)} has no branch to merge (detached), or the main checkout has none`);

  const f = {
    project: posix(dir),
    finishes: done,
    change: c?.change ?? null,
    folder: c?.folder ?? null,
    rel: c?.rel ?? null,
    archived: c?.archived ?? null,
    named: !!change,
    pick,
    stop: null,
    verify,
    skipped,
    decisions,
    branch,
    inWorktree: here !== main,
    mainCheckout: posix(main),
    worktree: wt ? { path: posix(wt.path), branch: wt.branch } : null,
    merge,
    push,
    roadmap,
    docs: fs.existsSync(path.join(dir, knowledgeRel(dir), 'docs')) ? `${knowledgeRel(dir)}/docs/index.html` : null,
    report: reportKept ? `${c.rel}/report.md` : null,
    reports: kit.reports ?? null,
    pictures,
    visualNotIgnored: files.other.some(p => WORKING_PICTURES.test(p)),
    uncommitted: files,
    left,
    blocked,
  };
  const { agreed, leftOut } = agreement(f);
  f.leftOut = [...new Set([...leftOut, ...(f.archived ? readLeftOut(dir, f.folder) : [])])];
  f.agreed = steps(f).filter(s => agreed.some(a => a.key === s.key)); // without what was left out at close
  if (steps(f).some(s => MARKS.includes(s.kind))) left.push('marks');
  return f;
}

// ---------- the one question, and an OK given before it (close-one-question; spec: change-close) ----------

const MARKS = ['prd', 'milestone'];

/**
 * The steps the one question names, in order: { kind, key, text }. The key names exactly what is agreed to, so a push to
 * another branch is another step. `planned`: as they will be once the change is archived and committed, for the OK
 * before merge, which is asked while it is still active.
 */
export function steps(f, { planned = false } = {}) {
  const out = [], canMerge = !!(f.worktree && f.merge?.ff);
  const add = (kind, key, text) => out.push({ kind, key, text });
  const marks = markSteps(f, { planned }).filter(m => !(f.leftOut ?? []).includes(m.key));
  const canPush = !!(f.push.target && f.push.remote && !f.push.reason);
  if (planned && f.change && !f.archived) add('archive', `archive:${f.change}`, `archive ${f.change}`);
  if (planned ? canMerge : f.left.includes('merge')) add('merge', `merge:${f.merge.from}>${f.merge.into}`, `merge ${f.merge.from} into ${f.merge.into}`);
  // Marking makes a commit, so a branch that was fully pushed has something to push again.
  if (f.left.includes('push') || (canPush && (planned || marks.length))) add('push', `push:${f.push.branch}>${f.push.remote}/${f.push.target}`, `push ${f.push.branch} to ${f.push.remote}/${f.push.target}`);
  if (planned ? canMerge : f.left.includes('worktree') && f.merge) add('worktree', `worktree:${f.worktree.path}`, 'remove the worktree');
  return [...out, ...marks];
}

/** The PRD and milestone steps that apply, also the ones the user left out. */
function markSteps(f, { planned = false } = {}) {
  if (!(planned || f.archived) || f.blocked.length) return [];
  return [...f.finishes.prds.map(p => ({ kind: 'prd', key: `prd:${p.file}`, text: `the PRD "${p.title}" as Shipped` })),
    ...f.finishes.milestones.map(m => ({ kind: 'milestone', key: `milestone:${m.id}`, text: `milestone ${m.id} (${m.title}) as done` }))];
}

/**
 * The fingerprint an OK is tied to: the whole repository but the files close itself writes (the plan, the knowledge folder
 * and the kit's own settings). With `rev`, what is committed there, which is what a merge or push sends.
 */
function okCode(dir, rev = null) {
  const top = git(dir, ['rev-parse', '--show-toplevel']);
  if (top == null) return null;
  const pre = posix(path.relative(real(top), real(dir))), at = p => (pre ? `${pre}/${p}` : p);
  // Packages that /kit:worktree linked are no code. On Mac and Linux an ignore rule for a folder doesn't match a link.
  const linked = rev ? [] : [...new Set(['node_modules', at('node_modules')])].filter(p => { try { return fs.lstatSync(path.join(top, p)).isSymbolicLink() && !git(top, ['ls-files', '--', p]); } catch { return false; } });
  return codeTree(top, { rev, skip: [...linked, at('openspec'), at(knowledgeRel(dir)), at('.claude/kit.json'), at('.gitignore')] });
}

function sentence(list) {
  const marks = list.filter(s => MARKS.includes(s.kind)).map(s => s.text);
  const s = [...list.filter(x => !MARKS.includes(x.kind)).map(x => x.text), ...(marks.length ? [`mark ${marks.join(' and ')}`] : [])].join(', ');
  return s && s.charAt(0).toUpperCase() + s.slice(1);
}

/** The steps the user's OK before merge covers, and the ones they left out. It counts only for an archived change that
 *  passed verify, and only while the branch that would be merged or pushed holds exactly the approved code, committed. When the merge applies and wasn't named, nothing is covered. */
function agreement(f) {
  const none = { agreed: [], leftOut: [] };
  if (!f.archived || !PASSED.includes(f.verify)) return none;
  const a = readAgreement(f.project, f.change);
  if (!a) return none;
  const from = f.merge ? (f.merge.merged ? f.merge.into : f.merge.from) : f.branch ?? 'HEAD';
  if (a.code !== okCode(f.project, `${from}^{tree}`)) return none;
  const now = steps({ ...f, leftOut: a.leftOut }), agreed = now.filter(s => a.keys.includes(s.key));
  if (now.some(s => s.kind === 'merge') && !agreed.some(s => s.kind === 'merge')) return none;
  return { agreed, leftOut: a.leftOut };
}

/** The OK before merge, asked while the change is active: { id, text, steps }. The id changes with the steps and
 *  with the code, so a yes never covers code that came after the question. */
export function okQuestion(f) {
  if (f.stop || !f.change || f.archived) return null;
  const list = steps(f, { planned: true }), code = okCode(f.project);
  return { code, id: crypto.createHash('sha256').update([code, ...list.map(s => s.key)].join('\n')).digest('hex').slice(0, 8), text: `${sentence(list)}?`, steps: list };
}

const leaveOutKinds = list => { for (const k of list) if (!MARKS.includes(k)) throw new Error(`--leave-out takes prd or milestone, not "${k}"`); return list; };

/** Records the user's yes to okQuestion: in the report, and for close on this computer. */
export function recordOk({ dir, change, id, leaveOut = [], pushTo, note }) {
  leaveOutKinds(leaveOut);
  const f = facts({ dir, change, pushTo }), q = okQuestion(f);
  if (!q) throw new Error(f.stop ?? `${change ?? 'the change'} is already archived: run /kit:close, which asks its own question`);
  if (q.id !== id) throw new Error(`the question changed since it was shown, so nothing is recorded. Ask again (id ${q.id}): ${q.text}`);
  if (!q.code) throw new Error('git can\'t read the project\'s code, so nothing is recorded');
  setOk({ dir: f.project, change: f.change, note });
  const out = q.steps.filter(s => leaveOut.includes(s.kind)), yes = q.steps.filter(s => !out.includes(s));
  writeAgreement(f.project, f.change, { code: q.code, keys: yes.map(s => s.key), leftOut: out.map(s => s.key), date: today() });
  // Close compares with what is committed: name what would make it ask again.
  const same = q.code === okCode(f.project, 'HEAD^{tree}'), plan = ['openspec', knowledgeRel(f.project)];
  const uncommitted = same ? [] : f.uncommitted.other.filter(p => !plan.some(x => p.startsWith(`${x}/`)));
  return { change: f.change, agreed: yes, text: sentence(yes), committed: same, uncommitted };
}

/** After the yes: the PRD to Shipped and the milestone to done. Returns the files to commit, relative to the project. */
export function mark({ dir, change, leaveOut = [] }) {
  leaveOutKinds(leaveOut);
  const f = facts({ dir, change });
  if (f.stop) throw new Error(f.stop);
  rememberLeftOut(f.project, f.folder, markSteps(f).filter(s => leaveOut.includes(s.kind)).map(s => s.key));
  const kdir = knowledgeDir(f.project), rel = p => `${knowledgeRel(f.project)}/${p}`, files = [], marked = [];
  for (const s of steps(f).filter(x => MARKS.includes(x.kind) && !leaveOut.includes(x.kind))) {
    const what = s.key.slice(s.key.indexOf(':') + 1);
    if (s.kind === 'prd') { setField(kdir, what, 'status', 'Shipped'); files.push(rel(what)); }
    else {
      const fileOf = () => rel(`roadmaps/${parseRoadmap(kdir).milestones.find(m => m.id === what).file}`);
      const before = fileOf();
      setStatus(kdir, { id: what, to: 'done' });
      files.push(...new Set([before, fileOf()]));
    }
    marked.push(s.text);
  }
  // The milestone's file moves to done/. Its old path is named only when git knows it, else git add would fail on it.
  return { marked, message: marked.length ? `Mark ${marked.join(' and ').replace(/"/g, '')}` : null, files: files.filter(p => fs.existsSync(path.join(f.project, p)) || git(f.project, ['ls-files', '--', p])), project: f.project };
}

// ---------- archived but not closed (offer-close-after-archive D4, D7-D9; spec: change-close "Archived but not closed") ----------

const LEFT = { commit: 'commit its files', merge: 'merge its branch back', worktree: 'remove its worktree' };
/** What's left of an unclosed change, in words. */
export const leftText = u => u.left.map(l => LEFT[l]).join(', ');
/** The one line next and status show. */
export const unclosedLine = u => `${u.change} is archived but not closed yet. Left: ${leftText(u)}. Close it with /kit:close ${u.ref ?? u.change}`;

/** The file with the changes the user said no to closing: in the git folder, so every worktree shares it and it's never committed. */
function declinedFile(dir) {
  const common = git(dir, ['rev-parse', '--git-common-dir']);
  return common == null ? null : path.join(path.resolve(dir, common), 'kit-close-declined');
}
const readDeclined = f => { try { return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean); } catch { return []; } };

/**
 * What isn't closed yet: the change archived last, then every older one that is archived in its own worktree while the
 * main checkout still has it active, newest first (without it, next would say to archive that one again). Each one is
 * { change, folder, ref, left: [commit, merge, worktree], elsewhere, last, declined }. ref is the name to use in commands:
 * the dated folder when the plain name isn't clear. elsewhere: archived in its worktree and not here.
 * It reports only what close can finish: the change's own files, and its own worktree with that branch. Never a push, a
 * roadmap edit, a branch with no worktree or the worktree of other work. Read-only. No git, or a git error: [].
 */
export function unclosedAll(dir) {
  dir = real(dir);
  const wts = worktrees(dir).filter(w => fs.existsSync(w.path));
  const main = wts[0];
  if (!main) return [];
  const sub = path.relative(path.resolve(git(dir, ['rev-parse', '--show-toplevel']) ?? dir), dir);
  const outside = archivedInOwnWorktree(dir), active = activeChanges(dir), declinedIn = declinedFile(dir);
  const declined = declinedIn ? readDeclined(declinedIn) : [];
  const newest = lastArchived(dir);
  const last = newestArchive([...(newest ? [{ n: newest, dir, wt: null }] : []), ...outside]);
  if (!last) return [];

  const state = at => {
    const change = DATED.exec(at.n)[2];
    // A worktree that has this archive and the same name active again was made for a new change with an old name.
    const again = w => { const root = path.join(w.path, sub); return archivedIn(root).includes(at.n) && activeChanges(root).includes(change); };
    // With no branch checked out there, close has nothing to merge or remove. It counts only while it holds the archive.
    const wt = at.wt ?? wts.slice(1).find(w => w.branch && isOwn(w, change) && !again(w)) ?? null;
    const activeAgain = activeChanges(at.dir).includes(change);
    const left = [];
    const paths = [`openspec/changes/archive/${at.n}`, ...(activeAgain ? [] : [`openspec/changes/${change}`])];
    const status = git(at.dir, ['status', '--porcelain', '-uall', '--', ...paths]) ?? '';
    if (status.split(/\r?\n/).some(l => l && !WORKING_PICTURES.test(l.slice(3).replace(/^"|"$/g, '')))) left.push('commit');
    if (wt?.branch && main.branch && !ok(dir, ['merge-base', '--is-ancestor', wt.branch, main.branch])) left.push('merge');
    if (wt) left.push('worktree');
    if (!left.length) return null;
    const same = new Set([...archivedIn(dir, change), ...archivedIn(at.dir, change), ...outside.map(x => x.n).filter(n => DATED.exec(n)[2] === change)]);
    return { change, folder: at.n, ref: same.size === 1 && !activeAgain ? change : at.n, left, elsewhere: !!at.wt, last: at === last, declined: declined.includes(at.n) };
  };
  // One entry per change, its newest archive.
  const nameOf = x => DATED.exec(x.n)[2];
  const older = outside.filter(x => active.includes(nameOf(x)) && nameOf(x) !== nameOf(last)).sort((a, b) => b.n.localeCompare(a.n, 'en'))
    .filter((x, i, xs) => xs.findIndex(y => nameOf(y) === nameOf(x)) === i);
  return [last, ...older].map(state).filter(Boolean);
}

/** The change archived last when it isn't closed yet, or null (see unclosedAll). */
export const unclosed = dir => unclosedAll(dir).find(u => u.last) ?? null;

/** Remembers that the user said no to closing an archived change (D7): next then shows a line and asks nothing. */
export function notNow({ dir, change }) {
  dir = real(dir);
  if (!change) throw new Error('not-now needs --change <name>');
  const file = declinedFile(dir);
  if (!file) throw new Error('this folder isn\'t in a git repository');
  const u = unclosed(dir);
  const folder = [u?.change, u?.folder].includes(change) ? u.folder : [...archivedIn(dir, change), ...archivedInOwnWorktree(dir).map(x => x.n).filter(n => n === change || DATED.exec(n)[2] === change)].sort().at(-1);
  if (!folder) throw new Error(`no archived change named "${change}"`);
  dropAgreement(dir, DATED.exec(folder)[2]); // a no takes back an earlier OK
  if (!readDeclined(file).includes(folder)) fs.appendFileSync(file, `${folder}\n`);
  return `won't ask about closing ${change} again. /kit:next keeps one line about it until it's closed`;
}

// ---------- CI after the push (faster-verify D8; spec: change-close "CI result after the push") ----------

// gh run list --commit <sha> --json ... (gh 2.106.1 manual, checked 2026-12-19). A failure is red; cancelled and
// skipped runs aren't failures of the code.
const CI_FIELDS = 'databaseId,name,workflowName,status,conclusion,url,headSha,createdAt';
const COMMIT = /^(?!-)[A-Za-z0-9._/~^-]+$/; // a sha, a branch or HEAD~1, never a git option
const RED = ['failure', 'timed_out', 'startup_failure', 'action_required'];
const defaultGh = () => { const p = locate('gh')?.path; return p ? (args, cwd) => { const r = spawnSync(p, args, { cwd, encoding: 'utf8', timeout: 60000 }); return { status: r.status ?? 1, out: `${r.stdout ?? ''}`, err: `${r.stderr ?? ''}` }; } : null; };

/**
 * The CI result of a pushed commit: { state: failed | running | passed | none | unchecked, commit, runs, why }.
 * Read-only: close never re-runs CI. `gh` is a runner (args, cwd) => { status, out, err }, or null when not installed.
 */
export function ci({ dir, commit, remote, gh = defaultGh() }) {
  // A value starting with "-" must never reach git as an option (security review S1 of kit-close).
  if (commit != null && !COMMIT.test(String(commit))) return { state: 'unchecked', commit: String(commit), runs: [], why: `not a commit: ${commit}` };
  const sha = git(dir, ['rev-parse', '--verify', '--quiet', `${commit ?? 'HEAD'}^{commit}`]);
  if (!sha) return { state: 'unchecked', commit: commit ?? null, runs: [], why: `no commit ${commit ?? 'HEAD'}` };
  const short = sha.slice(0, 7);
  let repo = null;
  const out = (state, why, runs = []) => ({ state, commit: short, runs, why, ...(repo ? { repo } : {}) });
  if (!gh) return out('unchecked', "gh isn't installed");
  // The same remote close pushes to: the upstream's, else origin, else the only or first one (as pushTarget).
  const remotes = (git(dir, ['remote']) ?? '').split(/\r?\n/).filter(Boolean);
  const name = remote ?? git(dir, ['config', '--get', `branch.${git(dir, ['rev-parse', '--abbrev-ref', 'HEAD'])}.remote`]) ?? (remotes.includes('origin') || !remotes.length ? 'origin' : remotes[0]);
  if (!/^(?!-)[A-Za-z0-9._-]+$/.test(name)) return out('unchecked', `not a remote name: ${name}`);
  const url = git(dir, ['remote', 'get-url', name]);
  if (!url) return out('unchecked', `no remote "${name}"`);
  // Only github.com itself, and gh is told the repo, so it can't read another remote's runs (verify S5, C6).
  const m = /^(?:https:\/\/(?:[^@/]+@)?github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i.exec(url);
  if (!m) return out('unchecked', `the remote "${name}" isn't on GitHub`);
  repo = `${m[1]}/${m[2]}`;
  const r = gh(['run', 'list', '--commit', sha, '--json', CI_FIELDS, '--limit', '50', '-R', repo], dir);
  if (r.status !== 0) return out('unchecked', `gh couldn't read the runs: ${(r.err || r.out).trim().split(/\r?\n/)[0] || `exit ${r.status}`}`);
  let runs;
  try { runs = JSON.parse(r.out || '[]'); } catch { return out('unchecked', "gh's answer wasn't JSON"); }
  if (!Array.isArray(runs)) return out('unchecked', "gh's answer wasn't a list of runs");
  // A workflow run again (by hand, or from a second event) counts by its newest run.
  const newest = new Map();
  for (const x of runs.filter(x => x && typeof x === 'object')) {
    // gh's answer is data from GitHub: an id must be a number, names are one short line, links are GitHub's (verify S6).
    const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f`]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    const run = { id: Number.isSafeInteger(x.databaseId) ? x.databaseId : null, name: clean(x.workflowName || x.name) || '?', status: clean(x.status), conclusion: clean(x.conclusion) || null, url: /^https:\/\/github\.com\/[\w./-]+$/.test(String(x.url ?? '')) ? x.url : '', at: String(x.createdAt ?? '') };
    const had = newest.get(run.name);
    if (!had || run.at > had.at) newest.set(run.name, run);
  }
  runs = [...newest.values()];
  if (!runs.length) return out('none', `no CI runs for ${short} yet`);
  const failed = runs.filter(x => x.status === 'completed' && RED.includes(x.conclusion));
  if (failed.length) return out('failed', failed.map(x => x.name).join(', '), runs);
  if (runs.some(x => x.status !== 'completed')) return out('running', runs.filter(x => x.status !== 'completed').map(x => x.name).join(', '), runs);
  if (!runs.some(x => x.conclusion === 'success')) return out('cancelled', runs.map(x => `${x.name} ${x.conclusion ?? x.status}`).join(', '), runs);
  return out('passed', '', runs);
}

/** CI as summary lines: a failure first and loud, then running or passed with links, or why it wasn't checked. */
export function ciLines(c) {
  if (!c) return [];
  const links = runs => runs.map(x => `  - ${x.name}: ${x.conclusion ?? x.status} ${x.url}`);
  if (c.state === 'failed') return [`CI FAILED on ${c.commit}: ${c.why}`, ...links(c.runs.filter(x => RED.includes(x.conclusion)))];
  if (c.state === 'running') {
    const open = c.runs.filter(x => x.status !== 'completed');
    const ids = open.filter(x => Number.isSafeInteger(x.id));
    return [`- CI: still running on ${c.commit} (${c.why})${ids.length ? `. To wait: ${ids.map(x => `gh run watch ${x.id} --exit-status${c.repo ? ` -R ${c.repo}` : ''}`).join(', ')}` : ''}`, ...links(open)];
  }
  if (c.state === 'passed') return [`- CI: passed on ${c.commit}`, ...links(c.runs)];
  if (c.state === 'cancelled') return [`- CI: no result on ${c.commit}: ${c.why}`, ...links(c.runs)];
  if (c.state === 'none') return [`- CI: not checked: ${c.why}`];
  return [`- CI: not checked (${c.why})`];
}

/** The one question about skipped flow steps (design D10), or null when nothing was skipped. */
export function flowQuestion(f) {
  if (!f.skipped?.length) return null;
  const steps = f.skipped.map(s => s.step);
  return `${f.skipped.map(s => s.why).join(' and ')}. ${steps.join(' and ').replace(/^./, x => x.toUpperCase())} first, or close anyway?`;
}

/** The question close asks once before anything leaves the machine (spec: change-close), without what the
 *  OK before merge covers. Null when there is nothing to ask. */
export function question(f) {
  const agreed = f.agreed.map(s => s.key), ask = steps(f).filter(s => !agreed.includes(s.key));
  return ask.length ? `${sentence(ask)}?` : null;
}

function factsText(f) {
  if (f.stop) return `stop: ${f.stop}`;
  const q = question(f), fq = flowQuestion(f), ok = okQuestion(f);
  const pushLine = f.push.target && !f.push.reason
    ? `${f.push.branch} -> ${f.push.remote}/${f.push.target} (target from ${f.push.source}, ${f.push.ahead == null ? 'new on the remote' : `${f.push.ahead} commit(s) ahead`})`
    : `none (${f.push.reason})`;
  return [
    f.change ? `change: ${f.change} (${f.folder})${f.archived ? '' : ', active'}${f.named ? '' : ' - picked by default'}` : `change: none${f.pick ? ` (active: ${f.pick.join(', ')}. Ask which, or close the branch alone)` : ' (no OpenSpec change involved)'}`,
    ...(f.archivedIn ? [`archived in: ${f.archivedIn} (close works there)`] : []),
    `verify: ${f.verify ?? 'n/a'}`,
    `branch: ${f.branch ?? '(detached)'}${f.inWorktree ? ` (worktree, main checkout ${f.mainCheckout})` : ''}`,
    `worktree: ${f.worktree ? `${f.worktree.path} (${f.worktree.branch ?? 'detached'})` : 'none'}`,
    `merge: ${f.merge ? `${f.merge.from} -> ${f.merge.into}: ${f.merge.merged ? 'already merged' : f.merge.ff ? 'can fast-forward' : 'CAN\'T fast-forward'}` : 'none'}`,
    `push: ${pushLine}`,
    `roadmap: ${f.roadmap.exists ? (f.roadmap.linked.length ? f.roadmap.linked.map(m => `${m.id} (${m.open.length} open task(s))`).join(', ') : 'no milestone links this change') : 'none'}`,
    `docs page: ${f.docs ?? 'none (no living docs)'}`,
    `report: ${f.report ?? 'not kept'}${f.reports ? ` (reports: ${f.reports})` : ''}`,
    `pictures: ${f.pictures?.error && !f.pictures.error.includes('manifest.json is missing') ? `can't read them: ${f.pictures.error}` : !f.pictures?.final ? 'none' : f.pictures.asked ? `asked already (kept ${f.pictures.kept.length})` : `${f.pictures.final} final picture(s), ${f.pictures.mode === 'claude' ? 'Claude picks (chosen at the check)' : f.pictures.mode === 'none' ? 'keep none (chosen at the check)' : 'ask which to keep'}`}`,
    `uncommitted: ${f.uncommitted.own.length} for this close${f.uncommitted.other.length ? `. Others, left out: ${f.uncommitted.other.join(', ')}` : ''}`,
    `open decisions: ${f.decisions.length ? f.decisions.map(d => `${d.id} ${d.text}`).join(' | ') : 'none'}`,
    `left: ${f.left.join(', ') || 'nothing'}`,
    ...f.blocked.map(b => `blocked: ${b}`),
    ...(f.visualNotIgnored ? ['warning: working pictures (visual/) are not git-ignored here, so they stay out of this close. Re-sync with /kit:start to add the line'] : []),
    `flow question: ${fq ?? 'none (the flow was followed)'}`,
    ...(f.agreed.length ? [`agreed: ${sentence(f.agreed)} (the user's OK before merge: do these without asking)`] : []),
    `question: ${q ?? (f.agreed.length ? 'none (the OK covers it all)' : 'none (nothing outward to ask)')}`,
    ...(ok ? [`OK question (before the archive): ${ok.text} [id ${ok.id}]`] : []),
  ].join('\n');
}

/** The end summary (spec: change-close "Close summary"), read from the git state now, plus what the skill says it did. */
export function summary({ dir, change, pushTo, roadmap, docs, report, merged, removed, marked, ci: ciOpt = null, ciGh, commit }) {
  const f = facts({ dir, change, pushTo });
  if (f.stop) return [`stop: ${f.stop}`];
  // What was left out stays left out for this change. An OK with no steps left is used up: a later change with this name asks again.
  if (f.archived) rememberLeftOut(f.project, f.folder, f.leftOut);
  if (f.archived && !steps(f).length) dropAgreement(f.project, f.change);
  // CI is read on the remote close pushed to (facts' push remote), not always origin.
  const ciResult = ciOpt && ciOpt !== true ? ciOpt : ciOpt === true || ciGh ? ci({ dir, commit, remote: f.push.remote ?? undefined, ...(ciGh ? { gh: ciGh } : {}) }) : null;
  const head = git(dir, ['log', '-1', '--format=%h %s', f.merge?.merged ? f.merge.into : 'HEAD']);
  const red = ciResult?.state === 'failed' ? ciLines(ciResult) : [];
  const L = [...red, f.change ? `Closed ${f.change}.` : `Closed ${f.branch ?? 'this work'} (no OpenSpec change).`, `- Commit: ${head ?? 'none'}`];
  L.push(`- Roadmap: ${roadmap ? `ticked ${roadmap}` : f.roadmap.exists ? 'not changed' : 'none in this project'}`);
  if (marked) L.push(`- Marked: ${marked}`);
  L.push(`- Docs page: ${docs && f.docs ? `rebuilt (${f.docs})` : f.docs ? 'not rebuilt' : 'none in this project'}`);
  if (f.change) L.push(`- Report: ${f.report ? `kept (${f.report})` : report === false ? 'skipped' : 'none'}`);
  if (f.pictures?.final) L.push(`- Pictures: ${f.pictures.asked ? (f.pictures.kept.length ? `kept ${f.pictures.kept.length} in ${f.rel}/pictures/ (${f.pictures.kept.join(', ')})` : 'none kept') : 'not asked yet'}`);
  if (f.merge) L.push(`- Merge: ${f.merge.merged ? `${f.merge.from} is in ${f.merge.into}` : f.merge.ff ? `not merged. Run git merge --ff-only ${f.merge.from} in ${f.mainCheckout}` : `not merged (${f.merge.into} moved on)`}`);
  else if (merged) L.push(`- Merge: ${merged} merged back`);
  if (f.push.target && !f.push.reason) L.push(`- Push: ${f.push.ahead === 0 ? `${f.push.branch} is on ${f.push.remote}/${f.push.target}` : `not pushed. Run git push ${f.push.remote} ${f.push.branch === f.push.target ? f.push.target : `${f.push.branch}:${f.push.target}`}`}`);
  else L.push(`- Push: not pushed: ${f.push.reason}`);
  if (ciResult && !red.length) L.push(...ciLines(ciResult));
  if (f.worktree) L.push(`- Worktree: still there (${f.worktree.path}). Remove it with /kit:worktree from the main checkout, which also deletes ${f.worktree.branch ? `branch ${f.worktree.branch}` : 'its branch'} once it's merged, and never forces`);
  else L.push(`- Worktree: ${removed ? `removed (${removed})` : 'none'}`);
  // other-builds: who can go on now. Only once this change is archived in the main checkout.
  const next = f.change && f.archived && isMerged(f.project, f.change) ? waiters(f.project, f.change) : [];
  for (const x of next) L.push(`- Was waiting for this: ${x.change} (${x.folder}). ${x.still.length ? `It still waits for ${x.still.join(' and ')}` : 'It can go on now'}`);
  if (f.uncommitted.own.length) L.push(`- Still uncommitted from this close: ${f.uncommitted.own.join(', ')}`);
  // Left for you: named once, no question (design D10).
  const left = [
    ...f.skipped.map(s => `${s.why} (${s.run})`),
    ...f.decisions.map(d => `decision ${d.id}${d.status === 'later' ? ' (Later)' : ''}: ${d.text}`),
    ...markSteps(f).map(s => (s.kind === 'prd' ? `${s.text.replace(/ as Shipped$/, '')} is still Building (/kit:prd)` : `${s.text.replace(/ as done$/, '')} isn't marked done (/kit:roadmap)`)),
    ...(f.visualNotIgnored ? ['working pictures (visual/) are not git-ignored: re-sync with /kit:start, or they may get committed by hand'] : []),
    ...(f.uncommitted.other.filter(p => !WORKING_PICTURES.test(p)).length ? [`uncommitted, not part of this close: ${f.uncommitted.other.filter(p => !WORKING_PICTURES.test(p)).join(', ')}`] : []),
  ];
  if (left.length) L.push('Left for you:', ...left.map(l => `- ${l}`));
  L.push('Next: /kit:next');
  return L;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const dir = path.resolve(opt('--dir') ?? '.');
  const json = args.includes('--json');
  const list = k => String(opt(k) ?? '').split(',').map(x => x.trim()).filter(Boolean);
  try {
    if (args[0] === 'facts') {
      const f = facts({ dir, change: opt('--change'), pushTo: opt('--push-to') });
      console.log(json ? JSON.stringify({ ...f, flowQuestion: f.stop ? null : flowQuestion(f), question: f.stop ? null : question(f), okQuestion: okQuestion(f) }, null, 2) : factsText(f));
    } else if (args[0] === 'summary') {
      for (const l of summary({ dir, change: opt('--change'), pushTo: opt('--push-to'), roadmap: opt('--roadmap'), docs: args.includes('--docs'), report: args.includes('--no-report') ? false : undefined, merged: opt('--merged'), marked: opt('--marked'), removed: opt('--removed'), ci: args.includes('--ci'), commit: opt('--commit') })) console.log(l);
    } else if (args[0] === 'not-now') {
      console.log(notNow({ dir, change: opt('--change') }));
    } else if (args[0] === 'ok') {
      const r = recordOk({ dir, change: opt('--change'), id: opt('--id'), leaveOut: list('--leave-out'), pushTo: opt('--push-to'), note: opt('--note') });
      console.log(json ? JSON.stringify(r, null, 2) : [`OK recorded for ${r.change}: ${r.text}`, ...(r.committed ? [] : [`close asks again unless the branch holds exactly this code. Commit or remove first: ${r.uncommitted.join(', ') || 'see git status'}`])].join('\n'));
    } else if (args[0] === 'take-back') {
      if (!opt('--change')) throw new Error('take-back needs --change <name>');
      const name = opt('--change').replace(/^\d{4}-\d{2}-\d{2}-/, ''), had = dropAgreement(dir, name);
      if (had == null) throw new Error(`"${name}" isn't a change name, or this folder isn't in a git repository`);
      const inReport = clearOk({ dir, change: name });
      console.log(`${had || inReport ? `the OK for ${name} is taken back` : `no OK was saved for ${name}`}: close asks its own question`);
    } else if (args[0] === 'mark') {
      const r = mark({ dir, change: opt('--change'), leaveOut: list('--leave-out') });
      console.log(json ? JSON.stringify(r, null, 2) : r.marked.length ? [`marked ${r.marked.join(' and ')}`, `commit message: ${r.message}`, `commit in ${r.project}:`, ...r.files.map(p => `  ${p}`)].join('\n') : 'nothing to mark');
    } else if (args[0] === 'ci') {
      const c = ci({ dir, commit: opt('--commit'), remote: opt('--remote') });
      console.log(json ? JSON.stringify(c, null, 2) : [`ci: ${c.state}`, ...ciLines(c)].join('\n'));
    } else throw new Error('usage: close.mjs <facts|summary|not-now|ok|take-back|mark|ci> --dir <project> [--change <name>] [--push-to <branch>] [--json]');
  } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 1; }
}
