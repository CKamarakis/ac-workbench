// Heads-up for /kit:next and /kit:status (several-people D5; spec project-status "Heads-up when the roadmap changed
// on main"): what changed in the roadmap on the main branch since this branch started. Git only: it reads the refs
// already on the machine, never fetches and stores nothing. Its own module, since status.mjs imports next.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { locate } from './locate.mjs';
import { knowledgeDir, parseFrontmatter } from './knowledge.mjs';

export const MAX_LINES = 3;
const DAY = 86400000;
const PREFIX = 'Since you branched, main changed the roadmap: ';
const NONE = { lines: [], fetch: null, main: null };

const runner = (git, dir) => args => {
  const r = spawnSync(git, args, { cwd: dir, encoding: 'utf8', timeout: 30000 });
  return r.status === 0 ? r.stdout.replace(/\s+$/, '') : null;
};

/** The main branch: origin/HEAD's target, else origin/main, origin/master, main, master. */
function findMain(run) {
  const sym = run(['symbolic-ref', '--quiet', 'refs/remotes/origin/HEAD']);
  for (const ref of [sym, 'refs/remotes/origin/main', 'refs/remotes/origin/master', 'refs/heads/main', 'refs/heads/master']) {
    if (ref && run(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]) != null) {
      return { ref, short: ref.replace(/^refs\/(remotes|heads)\//, ''), remote: ref.startsWith('refs/remotes/') };
    }
  }
  return null;
}

/** The IDs under ## Order in a roadmap.md text. */
const orderOf = text => {
  const out = [];
  let inOrder = false;
  for (const l of String(text ?? '').split(/\r?\n/)) {
    if (/^##\s/.test(l)) { inOrder = /^##\s+Order\s*$/.test(l); continue; }
    const m = inOrder ? /^\s*-\s+(\S+)/.exec(l) : null;
    if (m) out.push(m[1]);
  }
  return out;
};

/** What moved between two orders: the IDs outside the longest common run, each named by where it now stands. On a
 *  tie the one that moved forward is named ("M6 moved before M7", not "M7 moved to the end"). */
export function orderMoves(before, after) {
  const a = before.filter(x => after.includes(x)), b = after.filter(x => before.includes(x));
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const kept = new Set();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { kept.add(a[i]); i++; j++; } else if (dp[i + 1][j] > dp[i][j + 1]) i++; else j++;
  }
  return b.filter(x => !kept.has(x)).map(x => {
    const next = b[b.indexOf(x) + 1];
    return next ? `${x} moved before ${next}` : `${x} moved to the end`;
  });
}

const driftWhat = row => {
  const cells = row.split(/(?<!\\)\|/).map(c => c.trim());
  return cells.length > 3 ? `new drift entry ${cells[1]}: ${cells[2].replace(/\\\|/g, '|')}` : null;
};
const driftRows = text => String(text ?? '').split(/\r?\n/).filter(l => /^\|\s*\d{4}-\d{2}-\d{2}/.test(l));

/** { lines, fetch, main }: at most 3 heads-up lines (the session's track first) and a fetch hint, or nothing. */
export function headsUp(dir, { git = locate('git')?.path ?? 'git', track = null, now = Date.now() } = {}) {
  dir = path.resolve(dir);
  if (!git) return NONE;
  const run = runner(git, dir);
  if (run(['rev-parse', '--is-inside-work-tree']) !== 'true') return NONE;
  const main = findMain(run);
  if (!main) return NONE;
  // On the main branch itself there is nothing to compare.
  const branch = run(['symbolic-ref', '--quiet', '--short', 'HEAD']);
  if (branch === main.short || (main.remote && branch === main.short.replace(/^[^/]+\//, ''))) return { ...NONE, main: main.short };
  const fetch = main.remote ? fetchHint(run, dir, main, now) : null;
  const base = run(['merge-base', 'HEAD', main.ref]);
  if (!base) return { lines: [], fetch, main: main.short };
  const rel = path.relative(dir, path.join(knowledgeDir(dir), 'roadmaps')).split(path.sep).join('/') || '.';
  // No rename guessing (a deleted file and a similar new one stay two changes), and names unquoted (non-ASCII letters).
  const diff = run(['-c', 'core.quotePath=false', 'diff', '--name-status', '--no-renames', base, main.ref, '--', rel]);
  const show = (rev, p) => run(['show', `${rev}:${p}`]);
  const changes = [];
  for (const line of (diff ?? '').split('\n').filter(Boolean)) {
    const [st, ...paths] = line.split('\t');
    const p = paths.at(-1);
    const kind = st[0];
    if (/(^|\/)roadmaps\/roadmap\.md$/.test(p)) {
      const [was, now] = [orderOf(show(base, p)), orderOf(show(main.ref, p))];
      const moves = orderMoves(was, now);
      for (const t of moves) changes.push({ id: t.split(' ')[0], text: t });
      if (!moves.length && was.join() !== now.join()) changes.push({ id: null, text: 'the order changed' });
    } else if (/(^|\/)roadmaps\/(milestones|done)\/[^/]+\.md$/.test(p)) {
      const fm = parseFrontmatter(show(kind === 'D' ? base : main.ref, p) ?? '');
      const id = String(fm.data?.id ?? path.basename(p, '.md'));
      const what = kind === 'A' ? 'added' : kind === 'D' ? 'removed' : 'changed';
      // A milestone moved to done/ is one file removed and one added with the same ID: that's a change.
      const same = changes.find(c => c.file && c.id === id && c.kind !== kind && /^[AD]$/.test(kind) && /^[AD]$/.test(c.kind));
      const text = w => `${id}${fm.data?.title ? ` ${fm.data.title}` : ''} ${w}`;
      if (same) { same.text = text('changed'); same.kind = 'M'; } else changes.push({ id, text: text(what), file: true, kind });
    } else if (/(^|\/)roadmaps\/drift\/[^/]+\.md$/.test(p) && kind === 'A') {
      for (const r of driftRows(show(main.ref, p))) { const t = driftWhat(r); if (t) changes.push({ id: null, text: t }); }
    } else if (/(^|\/)roadmaps\/drift-log\.md$/.test(p)) {
      const old = new Set(driftRows(show(base, p)));
      for (const r of driftRows(show(main.ref, p)).filter(x => !old.has(x))) { const t = driftWhat(r); if (t) changes.push({ id: null, text: t }); }
    }
  }
  const mine = c => track && c.id && c.id.toLowerCase() === String(track).toLowerCase();
  const sorted = [...changes.filter(mine), ...changes.filter(c => !mine(c))];
  const shown = sorted.slice(0, MAX_LINES).map(c => `${PREFIX}${c.text}`);
  if (sorted.length > MAX_LINES) shown[MAX_LINES - 1] += `, and ${sorted.length - MAX_LINES} more`;
  return { lines: shown, fetch, main: main.short };
}

/** One line when main is a remote branch and the last fetch is over a day old, or never happened. */
function fetchHint(run, dir, main, now) {
  const common = run(['rev-parse', '--git-common-dir']);
  if (!common) return null;
  let at = null;
  try { at = fs.statSync(path.join(path.resolve(dir, common), 'FETCH_HEAD')).mtimeMs; } catch { /* never fetched */ }
  if (at != null && now - at <= DAY) return null;
  return `${main.short} may be out of date: ${at == null ? "git fetch hasn't run in this copy yet" : 'no fetch for over a day'}. Run git fetch to see the latest.`;
}
