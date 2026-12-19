#!/usr/bin/env node
// Project health check (change project-health-check; spec: project-health). Zero dependencies.
//
//   measure     --dir . [--json] [--no-run]       lights, trends and hotspots from git and the project's files. No AI.
//                                                  --no-run skips tests, smoke and audit (they show "not run").
//   review-plan --dir . --measure <file> [--json]  what the AI review would read: areas, files, a token estimate
//   parse-review --from <file>                      the reviewer's lines as JSON (findings, unreadable lines)
//   page        --dir . --measure <file> [--review <file>]   write <knowledge>/health/<date>.md (same day: replaced)
//   visibility  --dir . --set local|commit         keep health pages out of git, or commit them
//
// Read-only on the project except the page, and on the first page .gitignore and .claude/kit.json (design D8).

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { locate } from './locate.mjs';
import { localDate } from './local-date.mjs';
import { knowledgeDir, knowledgeRel } from './knowledge.mjs';
import { readState, result as verifyResult, codeTree, defaultRun } from './verify.mjs';

const DAY = 86400;
const posix = p => p.split(path.sep).join('/');

// ---------- git ----------

function gitRaw(dir, args, timeout = 60000) {
  const g = locate('git')?.path ?? 'git';
  const r = spawnSync(g, ['-c', 'core.quotePath=false', ...args], { cwd: dir, encoding: 'utf8', timeout, maxBuffer: 512 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}
const git = (dir, args, timeout) => { const o = gitRaw(dir, args, timeout); return o == null ? null : o.trim(); };
// The same, without blocking: blame runs many at a time (came back, design D5).
function gitAsync(dir, args, timeout = 30000) {
  return new Promise(resolve => {
    const g = locate('git')?.path ?? 'git';
    const c = spawn(g, ['-c', 'core.quotePath=false', ...args], { cwd: dir });
    let out = ''; const timer = setTimeout(() => c.kill(), timeout);
    c.stdout.setEncoding('utf8'); c.stdout.on('data', d => { out += d; });
    c.on('error', () => { clearTimeout(timer); resolve(null); });
    c.on('close', code => { clearTimeout(timer); resolve(code === 0 ? out : null); });
  });
}
async function pool(items, size, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}
const lines = s => (s ?? '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';

export function isGit(dir) { return git(dir, ['rev-parse', '--show-toplevel']) != null && git(dir, ['rev-parse', '--verify', '-q', 'HEAD']) != null; }

// ---------- settings ----------

export function settings(dir) {
  let stamp = {};
  try { stamp = JSON.parse(fs.readFileSync(path.join(dir, '.claude', 'kit.json'), 'utf8').replace(/^\uFEFF/, '')); } catch { /* none */ }
  const h = stamp.health && typeof stamp.health === 'object' ? stamp.health : {};
  const cb = h.came_back && typeof h.came_back === 'object' ? h.came_back : {};
  return {
    pages: h.pages === 'commit' || h.pages === 'local' ? h.pages : null,
    audit: h.audit !== false,
    maxLines: Number.isFinite(h.max_lines) ? h.max_lines : null,
    testBudget: Number.isFinite(h.test_budget_seconds) ? h.test_budget_seconds : null,
    cameBack: { share: Number.isFinite(cb.share) ? cb.share : 0.25, minLines: Number.isFinite(cb.min_lines) ? cb.min_lines : 10 },
  };
}

// ---------- what counts as code (design D4) ----------

const CODE_EXT = /\.(m?[jt]sx?|cjs|cts|css|scss|sass|less|html?|vue|svelte|astro|py|go|rs|java|kt|kts|swift|rb|php|cs|c|cc|cpp|h|hpp|sh|bash|ps1|sql|lua|dart|ex|exs|scala|clj)$/i;
const TEST_FILE = /(^|\/)(tests?|__tests__|e2e|spec)\/|\.(test|spec)\.[^/]+$/i;
const GENERATED = /(^|\/)(node_modules|dist|build|out|coverage|\.next|\.nuxt|\.svelte-kit|vendor|generated|__generated__)\//i;

export function notCodeDirs(dir) {
  return ['openspec/', '.claude/', `${knowledgeRel(dir)}/`];
}

export function isCode(p, skip) {
  return CODE_EXT.test(p) && !GENERATED.test(p) && !/\.min\.[jc]ss?$/.test(p) && !skip.some(s => p.startsWith(s));
}

// Lines per file at a commit, from a diff against the empty tree (repeatable: the commit, not the working tree).
function linesAt(dir, rev) {
  const out = gitRaw(dir, ['diff', '--numstat', '--relative', '--no-renames', EMPTY_TREE, rev, '--', '.']);
  const map = new Map();
  for (const l of lines(out)) { const [a, , f] = l.split('\t'); if (a !== '-' && f) map.set(f, Number(a)); }
  return map;
}

const INSTRUCTIONS = /(^|\/)(CLAUDE|AGENTS)\.md$|(^|\/)SKILL\.md$|^\.claude\/agents\/[^/]+\.md$|(^|\/)agents\/[^/]+\.md$/;

// ---------- lights (design D3) ----------

const light = (name, state, evidence) => ({ name, state, evidence });

function scriptsOf(dir) { try { return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8').replace(/^﻿/, '')).scripts ?? {}; } catch { return null; } }

/** Archived and active changes with their verify state. */
function verifyReports(dir) {
  const base = path.join(dir, 'openspec', 'changes');
  const out = [];
  const list = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };
  for (const n of list(path.join(base, 'archive'))) out.push({ name: n, archived: true, date: /^\d{4}-\d\d-\d\d/.exec(n)?.[0] ?? null, state: readState(path.join(base, 'archive', n, 'verify.md')) });
  for (const n of list(base).filter(n => n !== 'archive')) out.push({ name: n, archived: false, date: null, state: readState(path.join(base, n, 'verify.md')) });
  return out;
}

/** A passing verify whose code fingerprint matches the code now: its test result can stand in for a run (decision D2). */
export function reusableTests(dir, reports = verifyReports(dir), now = codeTree(dir)) {
  if (!now) return null;
  for (const r of reports) {
    const s = r.state;
    if (!s || s.code !== now || verifyResult(s) === 'fail') continue;
    const t = (s.tests ?? []).find(x => x.script === 'test' && x.result === 'pass');
    if (t) return { change: r.name, seconds: Number.isFinite(t.seconds) ? t.seconds : null };
  }
  return null;
}

function runTimed(run, cmd, dir) {
  const t0 = Date.now(); const r = run(cmd, dir);
  return { ...r, seconds: Number.isFinite(r.seconds) ? r.seconds : Math.round((Date.now() - t0) / 1000) }; // a test runner can give its own time
}

const tail = out => lines(out).slice(-3).join(' | ').slice(0, 300);

export function lights(dir, { run = defaultRun, noRun = false, codeLines = null, hasGit = true, today = localDate() } = {}) {
  const st = settings(dir);
  const scripts = scriptsOf(dir);
  const out = [];
  let testSeconds = null;

  // Tests
  if (!scripts) out.push(light('Tests', 'not set', 'no package.json'));
  else if (!('test' in scripts)) out.push(light('Tests', 'not set', 'no "test" script in package.json'));
  else {
    const reuse = hasGit ? reusableTests(dir) : null;
    if (reuse) { testSeconds = reuse.seconds; out.push(light('Tests', 'pass', `passed in /kit:verify of ${reuse.change}, and the code hasn't changed since`)); }
    else if (noRun) out.push(light('Tests', 'not set', 'not run (--no-run)'));
    else {
      const r = runTimed(run, 'npm test', dir); testSeconds = r.seconds;
      out.push(r.timedOut ? light('Tests', 'fail', `npm test ran out of time after ${r.seconds} s`)
        : r.status === 0 ? light('Tests', 'pass', `npm test passed in ${r.seconds} s`)
          : light('Tests', 'fail', `npm test failed (exit ${r.status})${tail(r.out) ? `: ${tail(r.out)}` : ''}`));
    }
  }

  // Smoke test
  if (!scripts || !('smoke' in scripts)) out.push(light('Smoke test', 'not set', 'no "smoke" script'));
  else if (noRun) out.push(light('Smoke test', 'not set', 'not run (--no-run)'));
  else { const r = runTimed(run, 'npm run smoke', dir); out.push(light('Smoke test', r.status === 0 && !r.timedOut ? 'pass' : 'fail', r.status === 0 && !r.timedOut ? `passed in ${r.seconds} s` : `failed${tail(r.out) ? `: ${tail(r.out)}` : ''}`)); }

  // Dependency audit (goes online: the page says so; health.audit false turns it off)
  if (!st.audit) out.push(light('Dependency audit', 'not set', 'turned off (health.audit is false)'));
  else if (!fs.existsSync(path.join(dir, 'package-lock.json'))) out.push(light('Dependency audit', 'not set', 'no package-lock.json'));
  else if (noRun) out.push(light('Dependency audit', 'not set', 'not run (--no-run)'));
  else {
    const r = run('npm audit --omit=dev --json', dir, 120000);
    // Only the JSON: npm may print notices after it (stdout and stderr come joined). It ends at a `}` on its own line.
    let v = null; try { const s = r.out.indexOf('{'); const e = r.out.slice(s).search(/\n\}\s*(\n|$)/); v = JSON.parse(e < 0 ? r.out.slice(s) : r.out.slice(s, s + e + 2)).metadata?.vulnerabilities; } catch { /* unreadable */ }
    if (!v) out.push(light('Dependency audit', 'not set', `npm audit gave no answer${tail(r.out) ? `: ${tail(r.out)}` : ''}`));
    else { const bad = (v.high ?? 0) + (v.critical ?? 0); out.push(light('Dependency audit', bad ? 'fail' : 'pass', `npm audit (online, production dependencies): ${v.critical ?? 0} critical, ${v.high ?? 0} high, ${v.moderate ?? 0} moderate, ${v.low ?? 0} low`)); }
  }

  // Secrets hook: pass when the commit hook runs gitleaks; never fail (the kit doesn't install one)
  if (!hasGit) out.push(light('Secrets hook', 'not set', 'not a git repository'));
  else {
    const hp = git(dir, ['config', 'core.hooksPath']);
    const hooksDir = hp ? path.resolve(git(dir, ['rev-parse', '--show-toplevel']) ?? dir, hp) : path.resolve(dir, git(dir, ['rev-parse', '--git-path', 'hooks']) ?? '.git/hooks');
    let text = ''; try { text = fs.readFileSync(path.join(hooksDir, 'pre-commit'), 'utf8'); } catch { /* none */ }
    out.push(/gitleaks/i.test(text) ? light('Secrets hook', 'pass', 'the commit hook runs gitleaks') : light('Secrets hook', 'not set', 'no commit hook runs gitleaks'));
  }

  // Verify reports on archived changes
  const reports = verifyReports(dir).filter(r => r.archived);
  if (!reports.length) out.push(light('Verify reports', 'not set', 'no archived changes'));
  else {
    const ok = reports.filter(r => r.state && verifyResult(r.state) !== 'fail');
    const over = reports.filter(r => r.state && verifyResult(r.state) === 'overridden').map(r => r.name);
    const cutoff = localDate(new Date(Date.parse(today) - 90 * DAY * 1000));
    // Changes archived before the project's first verify report predate the check: they don't count against it.
    const firstVerified = reports.filter(r => r.state && r.date).map(r => r.date).sort()[0] ?? null;
    const recentBad = reports.filter(r => r.date && r.date >= cutoff && firstVerified && r.date >= firstVerified && !(r.state && verifyResult(r.state) !== 'fail')).map(r => r.name);
    const older = reports.filter(r => !r.state && r.date && firstVerified && r.date < firstVerified).length;
    out.push(light('Verify reports', recentBad.length ? 'fail' : 'pass', `${ok.length} of ${reports.length} archived changes have a passing report${older ? ` (${older} archived before the first verify report)` : ''}${over.length ? `, ${over.length} overridden (${over.join(', ')})` : ''}${recentBad.length ? `. Missing or failing in the last 90 days: ${recentBad.join(', ')}` : ''}`));
  }

  // Size limit
  if (st.maxLines == null) out.push(light('Size limit', 'not set', 'set health.max_lines in .claude/kit.json'));
  else if (!codeLines) out.push(light('Size limit', 'not set', 'needs git'));
  else { const big = [...codeLines].filter(([, n]) => n > st.maxLines).sort((a, b) => b[1] - a[1]); out.push(light('Size limit', big.length ? 'fail' : 'pass', big.length ? `${big.length} code file(s) over ${st.maxLines} lines: ${big.slice(0, 5).map(([f, n]) => `${f} (${n})`).join(', ')}` : `no code file over ${st.maxLines} lines`)); }

  // Test time budget
  if (st.testBudget == null) out.push(light('Test time budget', 'not set', 'set health.test_budget_seconds in .claude/kit.json'));
  else if (testSeconds == null) out.push(light('Test time budget', 'not set', 'no test time measured'));
  else out.push(light('Test time budget', testSeconds > st.testBudget ? 'fail' : 'pass', `tests took ${testSeconds} s, budget ${st.testBudget} s`));

  return out;
}

// ---------- trends (design D5) ----------

function headTime(dir) { return Number(git(dir, ['log', '-1', '--format=%ct', 'HEAD'])); }

export function baseline(dir, skip = notCodeDirs(dir)) {
  // The newest release tag whose code differs from now: a tag on (or just before) HEAD would always read zero.
  const tags = lines(git(dir, ['tag', '--merged', 'HEAD', '--sort=-creatordate'])).slice(0, 20);
  for (const tag of tags) {
    const diff = lines(gitRaw(dir, ['diff', '--name-only', '--relative', tag, 'HEAD', '--', '.'])).filter(f => isCode(f, skip));
    if (diff.length) return { rev: tag, why: `since ${tag}, the last release with different code` };
  }
  // Tags, but none with different code: the page still names the release, and growth reads zero.
  if (tags.length) return { rev: tags[0], why: `since ${tags[0]} (no code changed since that release)` };
  const head = headTime(dir);
  const old = git(dir, ['rev-list', '-1', `--before=${head - 90 * DAY}`, 'HEAD']);
  if (old) return { rev: old, why: 'over the last 90 days (no tags)' };
  const first = lines(git(dir, ['rev-list', '--max-parents=0', 'HEAD'])).pop();
  return { rev: first, why: 'since the first commit (no tags, less than 90 days of history)' };
}

export function growth(dir, skip, now = linesAt(dir, 'HEAD')) {
  const b = baseline(dir, skip);
  const then = linesAt(dir, b.rev);
  const sum = (m, pick) => [...m].filter(([f]) => pick(f)).reduce((a, [, n]) => a + n, 0);
  const code = f => isCode(f, skip), instr = f => INSTRUCTIONS.test(f);
  return { baseline: b.why, baseRev: git(dir, ['rev-parse', '--short', b.rev]), code: { then: sum(then, code), now: sum(now, code) }, instructions: { then: sum(then, instr), now: sum(now, instr) } };
}

/** Requirements modified by 3 or more archived changes (from their delta specs, never commit messages). */
export function rewrittenRequirements(dir, min = 3) {
  const A = path.join(dir, 'openspec', 'changes', 'archive');
  const counts = {};
  let names = []; try { names = fs.readdirSync(A).sort(); } catch { return []; }
  for (const n of names) {
    const sd = path.join(A, n, 'specs');
    let caps = []; try { caps = fs.readdirSync(sd); } catch { continue; }
    for (const cap of caps) {
      let t = ''; try { t = fs.readFileSync(path.join(sd, cap, 'spec.md'), 'utf8'); } catch { continue; }
      let mod = false;
      for (const l of t.replace(/\r/g, '').split('\n')) {
        if (l.startsWith('## ')) mod = /MODIFIED/.test(l);
        else if (mod && l.startsWith('### Requirement:')) { const k = `${cap}: ${l.slice(16).trim()}`; counts[k] = (counts[k] ?? 0) + 1; }
      }
    }
  }
  return Object.entries(counts).filter(([, c]) => c >= min).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, count]) => ({ name, count }));
}

/**
 * Changes that came back (design D5): within 30 days of its archive, later commits rewrote or removed at least
 * `share` of the lines it added (and at least `minLines`). From git blame at the last commit in that window.
 * Only changes archived in the 120 days before HEAD. Stops after `budgetMs` and says so.
 */
export async function cameBack(dir, skip, { share = 0.25, minLines = 10, budgetMs = 60000 } = {}) {
  const started = Date.now();
  const head = headTime(dir);
  const A = 'openspec/changes/archive';
  let names = []; try { names = fs.readdirSync(path.join(dir, A)).filter(n => /^\d{4}-\d\d-\d\d-/.test(n)).sort(); } catch { return { measured: 0, back: [], incomplete: false }; }
  const ga = async (args, t) => { const o = await gitAsync(dir, args, t); return o == null ? null : o.trim(); };
  let incomplete = false;
  // Changes run 8 at a time: each needs a few git calls, and a git call costs about 0.1 s on Windows.
  const results = await pool(names, 8, async n => {
    if (Date.now() - started > budgetMs) { incomplete = true; return null; }
    const plain = n.replace(/^\d{4}-\d\d-\d\d-/, '');
    const hist = lines(await ga(['log', '--format=%H %ct', '--', `openspec/changes/${plain}`, `${A}/${n}`])).map(l => l.split(' '));
    if (!hist.length) return null;
    const archived = lines(await ga(['log', '--format=%H %ct', '--diff-filter=A', '--', `${A}/${n}`])).map(l => l.split(' ')).pop() ?? hist[0];
    const [arcSha, arcTime] = [archived[0], Number(archived[1])];
    if (head - arcTime > 120 * DAY) return null;
    const first = hist[hist.length - 1][0];
    const from = (await ga(['rev-parse', '-q', '--verify', `${first}^`])) || EMPTY_TREE;
    const [ownOut, numstat, check] = await Promise.all([
      ga(['rev-list', arcSha, ...(from === EMPTY_TREE ? [] : [`^${from}`])]),
      gitAsync(dir, ['diff', '--numstat', '--relative', '--no-renames', from, arcSha, '--', '.']),
      ga(['rev-list', '-1', `--before=${arcTime + 30 * DAY}`, 'HEAD']),
    ]);
    const own = new Set(lines(ownOut));
    const added = new Map();
    for (const l of lines(numstat)) { const [a, , f] = l.split('\t'); if (a !== '-' && f && isCode(f, skip) && Number(a) > 0) added.set(f, Number(a)); }
    const total = [...added.values()].reduce((a, b) => a + b, 0);
    const row = { change: n, measured: true };
    if (total < minLines || !check || own.has(check)) return row; // too small, or nothing came after it yet
    // The commit checked must hold the change (archived on a branch merged later, dates out of order): else skip it.
    if ((await ga(['merge-base', '--is-ancestor', arcSha, check])) == null) return row;
    // Files nothing touched after the archive keep all their lines: blame only the ones that changed since.
    const touched = new Set(lines(await ga(['diff', '--name-only', '--relative', '--no-renames', arcSha, check, '--', '.'])));
    let kept = 0;
    const toBlame = [...added.keys()].filter(f => { if (touched.has(f)) return true; kept += added.get(f); return false; });
    for (const bl of await Promise.all(toBlame.map(f => gitAsync(dir, ['blame', '--porcelain', check, '--', f])))) {
      if (bl == null) continue; // file gone or renamed: its lines count as removed
      for (const l of bl.split('\n')) { const m = /^([0-9a-f]{40}) \d+ \d+/.exec(l); if (m && own.has(m[1])) kept++; }
    }
    const rewritten = Math.max(0, total - kept);
    return { ...row, back: rewritten >= minLines && rewritten / total >= share ? { change: n, added: total, rewritten, files: [...added.keys()] } : null };
  });
  const done = results.filter(Boolean);
  // Stopped at the time limit: no partial count, so two runs on one commit never disagree (design, Risks).
  if (incomplete) return { measured: null, back: [], incomplete: true };
  return { measured: done.length, back: done.map(r => r.back).filter(Boolean), incomplete };
}

// ---------- hotspots (design D6) ----------

export function hotspots(dir, skip, now = linesAt(dir, 'HEAD'), { top = 5, withTests = false } = {}) {
  const since = headTime(dir) - 90 * DAY;
  const out = gitRaw(dir, ['log', '--relative', '--name-only', '--format=', `--since=${since}`, 'HEAD', '--', '.']);
  const commits = new Map();
  // Product code only: test files change with it, and would crowd the list (tests still count in growth).
  for (const f of lines(out)) if (now.has(f) && isCode(f, skip) && (withTests || !TEST_FILE.test(f))) commits.set(f, (commits.get(f) ?? 0) + 1);
  return [...commits].map(([file, c]) => ({ file, commits: c, lines: now.get(file), score: c * now.get(file), test: TEST_FILE.test(file) }))
    .sort((a, b) => b.score - a.score || a.file.localeCompare(b.file)).slice(0, top);
}

/** Active changes whose tasks.md or design.md name a file (path or file name). */
function namedByActive(dir, file) {
  const base = path.join(dir, 'openspec', 'changes');
  let names = []; try { names = fs.readdirSync(base).filter(n => n !== 'archive'); } catch { return []; }
  const short = path.posix.basename(file);
  return names.filter(n => ['tasks.md', 'design.md'].some(f => { try { const t = fs.readFileSync(path.join(base, n, f), 'utf8'); return t.includes(file) || new RegExp(`(^|[\\s\`/(])${short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(t); } catch { return false; } }));
}

// ---------- measure ----------

export async function measure(dir, opts = {}) {
  const hasGit = isGit(dir);
  const skip = notCodeDirs(dir);
  const st = settings(dir);
  const now = hasGit ? linesAt(dir, 'HEAD') : null;
  const codeLines = now ? new Map([...now].filter(([f]) => isCode(f, skip))) : null;
  const res = {
    date: opts.today ?? localDate(),
    commit: hasGit ? git(dir, ['rev-parse', '--short', 'HEAD']) : null,
    git: hasGit,
    lights: lights(dir, { ...opts, hasGit, codeLines }),
  };
  if (!hasGit) return { ...res, trends: null, hotspots: null };
  const cb = await cameBack(dir, skip, { ...st.cameBack, budgetMs: opts.budgetMs ?? 60000 });
  const hs = hotspots(dir, skip, now).map(h => {
    const backIn = cb.back.filter(b => b.files.includes(h.file)).map(b => b.change);
    const active = namedByActive(dir, h.file);
    return { ...h, cameBackIn: backIn, activeChanges: active, refactor: backIn.length > 0 && active.length > 0 };
  });
  return {
    ...res,
    codeLines: [...codeLines.values()].reduce((a, b) => a + b, 0),
    trends: { growth: growth(dir, skip, now), cameBack: cb, rewritten: rewrittenRequirements(dir) },
    hotspots: hs,
  };
}

// ---------- review plan (design D7) ----------

/** Files the project's checks rely on: test and CI config, git hooks, scripts named in hooks.json files. */
export function checkFiles(dir) {
  const tracked = lines(git(dir, ['ls-files']));
  const set = new Set(tracked);
  const out = new Set(tracked.filter(f => /^(vitest|jest|playwright|vite)\.config\.[cm]?[jt]s$|^\.github\/workflows\/|^\.husky\/|^\.githooks\//.test(f)));
  for (const f of tracked.filter(f => /(^|\/)hooks\.json$/.test(f))) {
    let t = ''; try { t = fs.readFileSync(path.join(dir, f), 'utf8'); } catch { continue; }
    const root = posix(path.dirname(path.dirname(f))); // a plugin's hooks/hooks.json: paths are from the plugin folder
    for (const m of t.matchAll(/([\w./${}-]+\.(?:m?js|cjs|sh|ps1|py))/g)) {
      const rel = m[1].replace(/^\$\{CLAUDE_PLUGIN_ROOT\}\//, '').replace(/^\.\//, '');
      for (const c of [rel, `${root}/${rel}`, `${posix(path.dirname(f))}/${path.posix.basename(rel)}`]) if (set.has(c)) out.add(c);
    }
  }
  return [...out].sort();
}

export function reviewPlan(dir, m) {
  const sizeOf = f => { try { return fs.statSync(path.join(dir, f)).size; } catch { return 0; } };
  const hot = (m.hotspots ?? []).map(h => h.file);
  const checks = checkFiles(dir).filter(f => !hot.includes(f));
  const large = (m.codeLines ?? 0) > 50000;
  let areas;
  if (!large) areas = [{ name: 'whole project', files: [...hot, ...checks] }];
  else {
    // One agent per top-level folder under the source root holding 10%+ of the code; the rest together; up to 5.
    const skip = notCodeDirs(dir);
    const byFile = linesAt(dir, 'HEAD');
    const code = [...byFile].filter(([f]) => isCode(f, skip));
    const total = code.reduce((a, [, n]) => a + n, 0);
    const tops = {}; for (const [f, n] of code) { const t = f.split('/')[0]; tops[t] = (tops[t] ?? 0) + n; }
    const root = Object.entries(tops).sort((a, b) => b[1] - a[1])[0][0];
    const sub = {}; for (const [f, n] of code) if (f.startsWith(`${root}/`) && f.split('/').length > 2) { const s = f.split('/').slice(0, 2).join('/'); sub[s] = (sub[s] ?? 0) + n; }
    const big = Object.entries(sub).filter(([, n]) => n >= total * 0.1).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([s]) => s);
    const scored = hotspots(dir, skip, byFile, { top: 400 });
    const pick = pred => scored.filter(h => pred(h.file)).slice(0, 5).map(h => h.file);
    areas = big.map(s => ({ name: s, files: pick(f => f.startsWith(`${s}/`)) }));
    areas.push({ name: 'the rest', files: [...new Set([...pick(f => !big.some(s => f.startsWith(`${s}/`))), ...checks])] });
    for (const f of hot) if (!areas.some(a => a.files.includes(f))) areas[areas.length - 1].files.push(f);
  }
  const est = areas.map(a => Math.ceil((20000 + a.files.reduce((s, f) => s + sizeOf(f), 0) / 4 * 2) / 10000) * 10000);
  const low = est.reduce((a, b) => a + b, 0);
  return { agents: areas.length, areas, tokens: { low, high: low * 2 } };
}

const VERDICTS = ['bug', 'refactor now', 'watch', 'quick win', 'leave alone', 'fine'];

/** Reads the reviewer's lines (`file:line | verdict | what | key`). Returns findings and the lines it couldn't read. */
export function parseReview(text) {
  const findings = [], bad = [];
  const t = String(text ?? '').trim();
  if (/^Nothing worth raising\.?$/.test(t)) return { findings, bad, nothing: true };
  for (const raw of t.split(/\r?\n/).map(l => l.trim().replace(/^[-*]\s+/, '').replace(/^`|`$/g, '')).filter(Boolean)) {
    if (/^```/.test(raw)) continue;
    const parts = raw.split(' | ').map(x => x.trim());
    const m = /^(.+?):(\d+)$/.exec(parts[0] ?? '');
    const verdict = (parts[1] ?? '').toLowerCase();
    if (parts.length < 4 || !VERDICTS.includes(verdict)) { bad.push(raw); continue; }
    findings.push({ file: m ? m[1] : parts[0], line: m ? Number(m[2]) : null, verdict, what: parts.slice(2, -1).join(' | '), key: parts.at(-1).toLowerCase() });
  }
  return { findings, bad, nothing: false };
}

// ---------- page (design D1, D2) ----------

const DATA = /<!-- kit-health-data (\{[\s\S]*?\}) -->/;
const cell = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const n = x => Number(x).toLocaleString('en-US');

// Under the project always (knowledgeRel falls back to knowledge/ for a folder outside it), so the page and its ignore line agree.
export function healthDir(dir) { return path.join(dir, knowledgeRel(dir), 'health'); }

export function readPage(file) { try { const m = DATA.exec(fs.readFileSync(file, 'utf8')); return m ? JSON.parse(m[1]) : null; } catch { return null; } }

/** The newest earlier page with saved numbers (not today's). */
export function previous(dir, date) {
  let files = []; try { files = fs.readdirSync(healthDir(dir)).filter(f => /^\d{4}-\d\d-\d\d.*\.md$/.test(f) && !f.startsWith(date)).sort().reverse(); } catch { return null; }
  for (const f of files) { const d = readPage(path.join(healthDir(dir), f)); if (d) return { file: f, data: d }; }
  return null;
}

function summary(m) {
  return {
    fails: m.lights.filter(l => l.state === 'fail').map(l => l.name),
    codeLines: m.trends?.growth.code.now ?? null,
    instructionLines: m.trends?.growth.instructions.now ?? null,
    cameBack: m.trends && !m.trends.cameBack.incomplete ? m.trends.cameBack.back.length : null,
    rewritten: m.trends ? m.trends.rewritten.length : null,
    hotspots: m.hotspots ? m.hotspots.map(h => h.file) : null,
  };
}

export function compare(now, before) {
  if (!before) return ['First check: nothing to compare with yet.'];
  const b = before.data.summary ?? {};
  const out = [];
  const num = (label, a, c, lowerIsBetter = true) => {
    if (a == null || c == null || a === c) return;
    const better = lowerIsBetter ? c < a : c > a;
    out.push(`${label}: ${n(a)} -> ${n(c)} (${better ? 'better' : 'worse'})`);
  };
  num('Failing lights', (b.fails ?? []).length, now.fails.length);
  num('Changes that came back', b.cameBack, now.cameBack);
  num('Requirements rewritten 3+ times', b.rewritten, now.rewritten);
  if (b.codeLines != null && now.codeLines != null && b.codeLines !== now.codeLines) out.push(`Code lines: ${n(b.codeLines)} -> ${n(now.codeLines)}`);
  const newFails = now.fails.filter(f => !(b.fails ?? []).includes(f)), fixed = (b.fails ?? []).filter(f => !now.fails.includes(f));
  if (newFails.length) out.push(`Newly failing: ${newFails.join(', ')}`);
  if (fixed.length) out.push(`Fixed since: ${fixed.join(', ')}`);
  const newHot = (now.hotspots ?? []).filter(f => !(b.hotspots ?? []).includes(f));
  if (newHot.length && b.hotspots) out.push(`New in the hotspots: ${newHot.join(', ')}`);
  return [`Compared with ${before.file}:`, ...(out.length ? out : ['No change in the measured numbers.'])];
}

/** Marks review findings new, open or resolved against the earlier page's (by file and key). */
export function markFindings(findings, before) {
  const old = before?.data.review?.findings ?? [];
  const id = f => `${f.file}#${f.key}`;
  const nowIds = new Set(findings.map(id));
  const oldIds = new Set(old.map(id));
  return {
    findings: findings.map(f => ({ ...f, mark: before?.data.review ? (oldIds.has(id(f)) ? 'still open' : 'new') : null })),
    resolved: before?.data.review ? old.filter(f => !nowIds.has(id(f))) : [],
  };
}

function verdict(m, review) {
  const fails = m.lights.filter(l => l.state === 'fail').map(l => l.name);
  const bugs = (review?.findings ?? []).filter(f => f.verdict === 'bug').length;
  const refactor = (m.hotspots ?? []).filter(h => h.refactor).length + (review?.findings ?? []).filter(f => f.verdict === 'refactor now').length;
  const parts = [];
  if (bugs) parts.push(`${bugs} bug${bugs > 1 ? 's' : ''} to fix`);
  if (refactor) parts.push(`${refactor} place${refactor > 1 ? 's' : ''} worth refactoring`);
  if (fails.length) return `**Overall: needs attention.** Failing: ${fails.join(', ')}${parts.length ? `, and ${parts.join(' and ')}` : ''}.`;
  return `**Overall: green${parts.length ? `, with ${parts.join(' and ')}` : ''}.**${m.git ? '' : ' Trends and hotspots need git.'}`;
}

export function render(m, review, before) {
  const s = summary(m);
  const rv = review && !review.skipped ? { ...review, ...markFindings(review.findings ?? [], before) } : review;
  const out = [`# Health check (${m.date})`, '', verdict(m, rv), '', `Commit ${m.commit ?? '(no git)'}. Measured from git and the project's own files. Nothing is collected or sent anywhere, except \`npm audit\` (see its light).`, ''];
  out.push('## Warning lights', '', '| Light | State | Evidence |', '|---|---|---|', ...m.lights.map(l => `| ${l.name} | ${l.state} | ${cell(l.evidence)} |`), '');
  if (!m.trends) out.push('## Trends', '', 'Not measured: this folder is not a git repository.', '', '## Hotspots', '', 'Not measured: needs git.', '');
  else {
    const g = m.trends.growth, cb = m.trends.cameBack;
    out.push('## Trends', '', '| Signal | Reading |', '|---|---|',
      `| Growth (${cell(g.baseline)}) | code ${n(g.code.then)} -> ${n(g.code.now)} lines. Instructions read every session (CLAUDE.md, skills, agents) ${n(g.instructions.then)} -> ${n(g.instructions.now)} lines |`,
      cb.incomplete ? '| Changes that came back | not measured: it took more than 60 seconds on this computer |' : `| Changes that came back | ${cb.back.length} of ${cb.measured} changes archived in the last 120 days had a quarter or more of their lines rewritten within 30 days${cb.back.length ? `: ${cb.back.map(b => `${b.change} (${b.rewritten} of ${b.added} lines)`).join(', ')}` : ''}. A signal, not a verdict |`,
      `| Decisions that keep changing | ${m.trends.rewritten.length} requirement(s) changed by 3 or more changes${m.trends.rewritten.length ? `: ${m.trends.rewritten.slice(0, 6).map(r => `${r.name} (${r.count})`).join(', ')}` : ''} |`, '');
    out.push('## Hotspots (changed most in 90 days, times size)', '', '| File | Commits | Lines | Note |', '|---|---|---|---|',
      ...m.hotspots.map(h => `| ${cell(h.file)} | ${h.commits} | ${n(h.lines)} | ${h.refactor ? `**time to refactor**: came back in ${h.cameBackIn.join(', ')}, and ${h.activeChanges.join(', ')} is about to touch it` : h.cameBackIn.length ? `came back in ${h.cameBackIn.join(', ')}` : h.test ? 'test file' : ''} |`), '');
  }
  out.push('## AI review', '');
  if (!rv) out.push('Not run.', '');
  else if (rv.skipped) out.push(`Skipped${rv.reason ? `: ${rv.reason}` : ''}.`, '');
  else {
    const by = v => rv.findings.filter(f => f.verdict === v);
    const row = f => `- ${f.mark ? `[${f.mark}] ` : ''}\`${f.file}${f.line ? `:${f.line}` : ''}\`: ${f.what}`;
    out.push(`${rv.agents ?? 1} agent(s), about ${n(rv.tokens ?? 0)} tokens. Every bug below was checked in the code${rv.dropped ? `, and ${rv.dropped} claim(s) that didn't hold were left out` : ''}.`, '');
    for (const [title, v] of [['Bugs', 'bug'], ['Refactor now', 'refactor now'], ['Watch', 'watch'], ['Quick wins', 'quick win'], ['Leave alone', 'leave alone'], ['Looks bad but is fine', 'fine']]) {
      const list = by(v); if (list.length) out.push(`### ${title}`, '', ...list.map(row), '');
    }
    if (rv.resolved?.length) out.push('### Resolved since the last check', '', ...rv.resolved.map(f => `- \`${f.file}\`: ${f.what}`), '');
    out.push('Quick wins, "looks bad but is fine" and the resolved and new marks follow ideas from tech-debt-skill (MIT, github.com/ksimback/tech-debt-skill).', '');
  }
  out.push('## Over time', '', ...compare(s, before).map((l, i) => (i === 0 ? l : `- ${l}`)), '');
  const next = [
    ...m.lights.filter(l => l.state === 'fail').map(l => `Fix the failing light: ${l.name} (${l.evidence}).`),
    ...(rv?.findings ?? []).filter(f => f.verdict === 'bug' || f.verdict === 'refactor now').map(f => `${f.verdict === 'bug' ? 'Fix' : 'Refactor'} \`${f.file}${f.line ? `:${f.line}` : ''}\`: ${f.what}`),
    ...(m.hotspots ?? []).filter(h => h.refactor).map(h => `Refactor ${h.file} before ${h.activeChanges.join(', ')} changes it.`),
  ];
  out.push("## What's next", '', ...(next.length ? next.map((x, i) => `${i + 1}. ${x}`) : ['Nothing urgent. Run it again before the next release.']), '');
  const data = { summary: s, lights: m.lights, trends: m.trends, hotspots: m.hotspots, review: rv && !rv.skipped ? { findings: rv.findings.map(({ mark, ...f }) => f) } : null };
  out.push(`<!-- kit-health-data ${JSON.stringify(data).replace(/-->/g, '--\\u003e')} -->`, '');
  return out.join('\n');
}

// ---------- visibility (design D8) ----------

export function localIgnore(dir) {
  return ['# kit: health pages kept local (.claude/kit.json "health": {"pages": "local"})', `${knowledgeRel(dir)}/health/`];
}

export function setVisibility(dir, value) {
  if (value !== 'commit' && value !== 'local') throw new Error('--set must be local or commit');
  const stampFile = path.join(dir, '.claude', 'kit.json');
  let stamp = {};
  if (fs.existsSync(stampFile)) {
    // Never write over a kit.json that can't be read: that would lose every other saved setting (code review).
    try { stamp = JSON.parse(fs.readFileSync(stampFile, 'utf8').replace(/^\uFEFF/, '')); } catch { throw new Error(".claude/kit.json isn't valid JSON, so the health setting wasn't saved: fix the file, then run it again"); }
  }
  stamp.health = { ...(stamp.health && typeof stamp.health === 'object' ? stamp.health : {}), pages: value };
  fs.mkdirSync(path.dirname(stampFile), { recursive: true });
  fs.writeFileSync(stampFile, JSON.stringify(stamp, null, 2) + '\n');
  const ignFile = path.join(dir, '.gitignore');
  let ign = ''; try { ign = fs.readFileSync(ignFile, 'utf8'); } catch { /* none */ }
  const eol = /\r\n/.test(ign) ? '\r\n' : '\n';
  const ls = ign.replace(/\r\n/g, '\n').split('\n');
  const block = localIgnore(dir);
  let changed = false, next = ign;
  const head = ls.indexOf(block[0]);
  if (value === 'local' && !ls.includes(block[1])) { next = ign.replace(/\s*$/, ign.trim() ? eol + eol : '') + block.filter(l => !ls.includes(l)).join(eol) + eol; changed = true; }
  else if (value === 'commit' && head >= 0) {
    next = ls.filter((l, i) => !(i === head || (i === head + 1 && l === block[1]))).join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '\n').replace(/\n/g, eol);
    changed = true;
  }
  if (changed) fs.writeFileSync(ignFile, next);
  const tracked = value === 'local' ? lines(git(dir, ['ls-files', '--', block[1]])) : [];
  return { pages: value, gitignore: changed, tracked };
}

export function writePage(dir, m, review = null) {
  const st = settings(dir);
  // No setting yet: local. "commit" set by hand after the local block was added: the block goes (spec: "Committed").
  let vis = st.pages ? null : setVisibility(dir, 'local');
  if (st.pages === 'commit') { let ign = ''; try { ign = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8'); } catch { /* none */ } if (ign.replace(/\r/g, '').split('\n').includes(localIgnore(dir)[0])) vis = setVisibility(dir, 'commit'); }
  const before = previous(dir, m.date);
  // One page a day: an existing page for today (also one named <date>-<something>.md) is the one replaced.
  let today = null; try { today = fs.readdirSync(healthDir(dir)).filter(f => f.startsWith(m.date) && f.endsWith('.md')).sort()[0] ?? null; } catch { /* no folder yet */ }
  const file = path.join(healthDir(dir), today ?? `${m.date}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const replaced = fs.existsSync(file);
  fs.writeFileSync(file, render(m, review, before));
  return { file: posix(path.relative(dir, file)), replaced, visibility: vis, previous: before?.file ?? null };
}

// ---------- CLI ----------

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) o[k] = true; else { o[k] = v; i++; } }
    else o._.push(a);
  }
  return o;
}

const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));

async function main(argv) {
  const o = args(argv);
  const dir = path.resolve(o.dir ?? '.');
  const cmd = o._[0];
  if (cmd === 'measure') {
    const m = await measure(dir, { noRun: !!o['no-run'] });
    if (o.json) console.log(JSON.stringify(m, null, 2));
    else {
      console.log(`health ${m.date} at ${m.commit ?? '(no git)'}`);
      for (const l of m.lights) console.log(`  ${l.state.padEnd(8)} ${l.name}: ${l.evidence}`);
      if (m.hotspots) for (const h of m.hotspots) console.log(`  hotspot  ${h.file} (${h.commits} commits x ${h.lines} lines)${h.refactor ? ' time to refactor' : ''}`);
    }
  } else if (cmd === 'review-plan') {
    if (!o.measure) throw new Error('--measure <file> is required (from measure --json)');
    const p = reviewPlan(dir, readJson(o.measure));
    if (o.json) console.log(JSON.stringify(p, null, 2));
    else console.log(`AI review: ${p.agents} agent(s), about ${n(p.tokens.low)} to ${n(p.tokens.high)} tokens\n${p.areas.map(a => `  ${a.name}: ${a.files.length} files`).join('\n')}`);
  } else if (cmd === 'parse-review') {
    if (!o.from) throw new Error('--from <file> is required (the reviewer\'s answer)');
    console.log(JSON.stringify(parseReview(fs.readFileSync(o.from, 'utf8')), null, 2));
  } else if (cmd === 'page') {
    if (!o.measure) throw new Error('--measure <file> is required (from measure --json)');
    const r = writePage(dir, readJson(o.measure), o.review ? readJson(o.review) : null);
    console.log(`${r.replaced ? 'replaced' : 'wrote'} ${r.file}${r.previous ? ` (compared with ${r.previous})` : ' (first check)'}`);
    if (r.visibility) console.log(`health pages are kept local: ${r.visibility.gitignore ? 'added to .gitignore' : '.gitignore already had them'} ("health": {"pages": "commit"} in .claude/kit.json to commit them)`);
  } else if (cmd === 'visibility') {
    const r = setVisibility(dir, o.set);
    console.log(`health pages: ${r.pages}${r.gitignore ? ' (.gitignore updated)' : ''}${r.tracked.length ? `. Already in git: ${r.tracked.join(', ')} (git rm --cached to stop tracking them)` : ''}`);
  } else {
    console.log('usage: health.mjs measure|review-plan|page|visibility --dir . (see the top of this file)');
    process.exitCode = 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(e => { console.error(`error: ${e.message}`); process.exitCode = 1; });
}
