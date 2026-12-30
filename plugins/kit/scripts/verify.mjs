// /kit:verify: checks one OpenSpec change before archive (quality-gates design D1, D2; spec: quality-gates).
// HARD items block (failing required test, missing required test where the policy says so, high security
// finding); everything else is ADVISORY. The report is <change>/verify.md: readable Markdown plus a data
// comment the archive gate and /kit:next read. Zero dependencies.
// Usage: node verify.mjs <command> --dir <project> --change <name> [--json]
//   run [--fresh] [--wait] [--with build | --skip build] run the policy's tests (on the same code, the ones that passed are reused) + changed-files check
//   others                                   read-only: other verify runs going now in this project (--wait waits for them, an hour at most)
//   finding --source security|code|spec|probe|ui [--severity high|medium|low] --text "..."   (severity required for security|code)
//   reviewed --source security|code|spec|ui --how ran|substitute|skipped [--note "why"]
//   scenarios                                read-only: the change's scenarios and which have a test
//   scenario --name "<capability>: <scenario>" (--test <path> | --by-hand --note "...")   record how a scenario is checked
//   ok [--note "..."]                        record the user's OK before merge (high-risk changes)
//   browser --result pass|issues [--issue "..."]... [--shots a.png,b.png]   only when the user asks
//   override --item <id> --reason "..."      only when the user asks
//   open                                     the review findings still open (neither resolved nor kept)
//   keep --item <id> --reason "..."          an advisory finding the user leaves as it is, with their reason
//   docs-scan                                read-only: docs last updated, code commits since, receipt, deps
//   docs-sync --proposed N --written N --declined N --left-out N [--unplanned a,b]   record the docs-sync summary
//   status                                   missing | pass | fail | overridden
//   prepush --install                        opt-in git pre-push hook (never overwrites)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadRegistry } from './setup.mjs';
import { locate } from './locate.mjs';
import { decisionStatus, openLine } from './decisions.mjs';
import { parseSafeguards, chose } from './safeguards-data.mjs';
import { webUi } from './project.mjs';
import { knowledgeDir } from './knowledge.mjs';
import { localDate } from './local-date.mjs';
import { testRuns, runText, startTestRun } from './sessions.mjs';
import { dropAgreement } from './agreement.mjs';

// Time limit per test command (spec: quality-gates "Test command time limit"). To allow longer runs, raise this
// number; a kit update resets it.
export const TEST_TIMEOUT_MINUTES = 15;
// Shown in the ran-out message with the home folder as ~, so a committed report doesn't carry the username.
export const homeRelative = (p, home = os.homedir()) => {
  const inHome = home && p.toLowerCase().startsWith(home.toLowerCase()) && /^[\\/]?$/.test(p.charAt(home.length));
  return (inHome ? '~' + p.slice(home.length) : p).replace(/\\/g, '/');
};
const SELF = homeRelative(fileURLToPath(import.meta.url));

// Review sources (each has a row in the report) and finding sources a user can resolve; one list each.
const REVIEW_SOURCES = ['security', 'code', 'spec', 'ui'];
const RESOLVABLE = ['security', 'code', 'browser', 'spec', 'probe', 'ui'];

const DATA = /<!-- kit-verify-data (\{[\s\S]*?\}) -->/;
const SEVERITIES = ['high', 'medium', 'low'];
const today = () => localDate();
const posix = p => p.split(path.sep).join('/');

// ---------- inputs ----------

export function changeDir(dir, change) {
  if (!change || !/^[a-z0-9][a-z0-9-]*$/.test(change)) throw new Error('--change <name> is required (kebab-case)');
  const d = path.join(dir, 'openspec', 'changes', change);
  if (!fs.existsSync(d)) throw new Error(`change not found: openspec/changes/${change}`);
  return d;
}

export function projectType(dir) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, '.claude', 'kit.json'), 'utf8')).project_type || 'none'; } catch { return 'none'; }
}

export function policyFor(registry, type) {
  const all = registry.project_types ?? {};
  return all[type] ?? all.none ?? { tests: [{ script: 'test', required: false }], missing_required: 'advisory', advisory: [] };
}

const scriptsOf = dir => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).scripts ?? {}; } catch { return {}; } };

// timedOut: the child was stopped by the time limit (not a crash by signal, not a non-zero exit).
export const defaultRun = (cmd, cwd, timeoutMs = TEST_TIMEOUT_MINUTES * 60000) => {
  const r = spawnSync(cmd, { cwd, shell: true, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status ?? 1, timedOut: r.error?.code === 'ETIMEDOUT', out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
};

function git(dir, args) {
  const g = locate('git')?.path ?? 'git';
  const r = spawnSync(g, args, { cwd: dir, encoding: 'utf8', timeout: 30000, maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout.trim() : null;
}

// ---------- changed files without tests (advisory, design D2) ----------

const SRC = /^(src|app)\/.*\.(ts|tsx|js|jsx)$/;
const isTest = f => /\.(test|spec)\.(ts|tsx|js|jsx|mjs|cjs)$/.test(f) || /(^|\/)(__tests__|tests?)\//.test(f);
const isSource = f => SRC.test(f) && !isTest(f) && !/\.d\.ts$/.test(f) && !/(^|\/)[^/]*\.config\.[^/]+$/.test(f);

/** The commit the change started from: merge-base with main/master, else the change folder's first commit. Working on
 *  main makes the merge-base HEAD itself, which would hide every committed file: then the change folder's first commit
 *  is used too, so files committed straight to main still count (health review finding). */
export function baseCommit(dir, change) {
  const mb = git(dir, ['merge-base', 'HEAD', 'main']) ?? git(dir, ['merge-base', 'HEAD', 'master']);
  const onMain = ['main', 'master'].includes(git(dir, ['rev-parse', '--abbrev-ref', 'HEAD']));
  if (mb && (!onMain || mb !== git(dir, ['rev-parse', 'HEAD']))) return mb;
  return changeStart(dir, change) ?? mb;
}

/** The commit before the change folder first appeared (the empty tree when that was the first commit), so the files
 *  committed with the change folder count too (code review). Null when the folder was never committed. */
export function changeStart(dir, change) {
  const first = (git(dir, ['log', '--reverse', '--format=%H', '--', `openspec/changes/${change}`]) ?? '').split('\n')[0] || null;
  if (!first) return null;
  return git(dir, ['rev-parse', '-q', '--verify', `${first}^`]) ?? '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
}

export function changedFiles(dir, change) {
  const base = baseCommit(dir, change);
  const diff = git(dir, ['-c', 'core.quotePath=false', 'diff', '--name-only', base ?? 'HEAD']);
  const untracked = git(dir, ['-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard', '--full-name']);
  return [...new Set([...(diff ?? '').split('\n'), ...(untracked ?? '').split('\n')].map(s => s.trim()).filter(Boolean))].sort();
}

const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
const ENV_FILE = /(^|\/)\.env(\.[\w-]+)?$/;
const SKIP_DIRS = new Set(['node_modules', '.git', '.next', '.svelte-kit', 'dist', 'build', '.kit-tmp']);

/** .env files in an ignored folder that git lists as one entry (verify S7): a few levels down, no package folders. */
function envFilesIn(dir, rel, depth = 0) {
  if (depth > 3) return [];
  let entries = [];
  try { entries = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return []; }
  return entries.flatMap(e => {
    const p = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? [] : envFilesIn(dir, p, depth + 1);
    return ENV_FILE.test(p) ? [p] : [];
  });
}

/** The main checkout's folder when `dir` is in a linked worktree, else null. */
function mainCheckout(dir) {
  const first = (git(dir, ['worktree', 'list', '--porcelain']) ?? '').split('\n')[0] ?? '';
  const main = first.startsWith('worktree ') ? path.resolve(first.slice(9).trim()) : null;
  const top = git(dir, ['rev-parse', '--show-toplevel']);
  return main && top && path.resolve(top) !== main ? { main, top: path.resolve(top) } : null;
}

/**
 * Git-ignored env files (.env, .env.local) changed since the branch started: they never show in changedFiles, but
 * a changed secret is a reason for the security review. Read by file time against the base commit's time (all of
 * them when the change started with the repo). In a worktree, a file the same as the main checkout's is a copy made
 * by /kit:worktree, not a change (verify C2).
 */
export function ignoredEnvFiles(dir, change) {
  const base = baseCommit(dir, change);
  const since = base === EMPTY_TREE ? 0 : Number(git(dir, ['log', '-1', '--format=%ct', base ?? 'HEAD'])) * 1000;
  if (base !== EMPTY_TREE && !since) return [];
  const ignored = (git(dir, ['ls-files', '--others', '--ignored', '--exclude-standard', '--directory']) ?? '').split('\n').map(s => s.trim()).filter(Boolean);
  const files = ignored.flatMap(f => f.endsWith('/') ? (SKIP_DIRS.has(f.split('/').at(-2)) ? [] : envFilesIn(dir, f.slice(0, -1))) : [f])
    .filter(f => ENV_FILE.test(f) && !/(^|\/)node_modules\//.test(f));
  const wt = mainCheckout(dir);
  const sameAsMain = f => {
    if (!wt) return false;
    try { return fs.readFileSync(path.join(dir, f)).equals(fs.readFileSync(path.join(wt.main, path.relative(wt.top, path.join(dir, f))))); } catch { return false; }
  };
  return [...new Set(files)].filter(f => {
    try { return fs.statSync(path.join(dir, f)).mtimeMs > since && !sameAsMain(f); } catch { return false; }
  }).sort();
}

export function untestedFiles(dir, changed) {
  const all = new Set([...(git(dir, ['ls-files']) ?? '').split('\n'), ...(git(dir, ['ls-files', '--others', '--exclude-standard']) ?? '').split('\n')].filter(Boolean));
  const testNames = new Set([...all].filter(isTest).map(f => path.posix.basename(f).replace(/\.(test|spec)\.[^.]+$/, '')));
  // A test file changed in the same change covers the source files it names (an import or a path), not every file:
  // one edited test used to hide every other hint (health review).
  const changedTests = changed.filter(isTest).map(f => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch { return ''; } });
  const stem = f => path.posix.basename(f).replace(/\.[^.]+$/, '');
  const named = f => changedTests.some(t => new RegExp(`[/'"\`]${stem(f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\.[cm]?[jt]sx?)?['"\`]`).test(t));
  return changed.filter(isSource).filter(f => !testNames.has(stem(f)) && !named(f));
}

// ---------- browser-check hint (browser-check-hint D1-D3; spec: quality-gates "On-demand browser check") ----------

// A new page or route: Next.js app/**/page.* and pages/** (not _app, _document, api/), SvelteKit +page.svelte, src/routes/**.
// Not API routes, +server/+layout files, or files and folders starting with _ (helpers, _app, _document).
const PAGE = new RegExp([
  /(^|\/)app\/(.+\/)?page\.(tsx|jsx|ts|js)$/.source, // Next.js app router
  /^(src\/)?pages\/(?!api\/)(?:(?!_)[^/]+\/)*(?!_)[^/]+\.(tsx|jsx|js)$/.source, // Next.js pages router
  /(^|\/)\+page\.svelte$/.source, // SvelteKit
  /^(app|src)\/routes\/(?!api\/)(?:[^/]+\/)*[^/+_][^/]*\.(tsx|jsx|vue)$/.source, // Remix, TanStack and similar
].join('|'));
const UI_EXT = ['ts', 'tsx', 'js', 'jsx', 'vue', 'svelte'];
const UI_CODE = new RegExp(`\\.(${UI_EXT.join('|')})$`);
// Click and change handlers are left out on purpose: nearly every UI change has them (design D3).
const INPUT_FAMILY = 'Pointer|Touch|Key|Wheel|Gesture|Paste|Mouse|Drag|Drop';
// A handler named on<Family>... followed by = : or ( ; or addEventListener("<family>...").
const INPUT = new RegExp(`\\bon(?:${INPUT_FAMILY})[A-Za-z]*(?=\\s*[=:(])|addEventListener\\(\\s*["'\`]((?:${INPUT_FAMILY.toLowerCase()})[a-z]*)`);
const label = m => (m[1] ? `addEventListener("${m[1]}")` : m[0]);
// Paths as written (no octal quoting of non-ASCII names), so they can be read back.
const gitq = (dir, args) => git(dir, ['-c', 'core.quotePath=false', ...args]);
const lines_ = s => (s ?? '').split('\n').map(x => x.replace(/\t$/, '').trim()).filter(Boolean);

/** Signals that a browser check is worth it: pages added and input handling added since the change's base. */
export function browserSignals(dir, change) {
  const base = baseCommit(dir, change) ?? 'HEAD';
  const untracked = lines_(gitq(dir, ['ls-files', '--others', '--exclude-standard']));
  const added = [...lines_(gitq(dir, ['diff', '--name-only', '--diff-filter=A', base])), ...untracked];
  const pages = [...new Set(added.filter(f => PAGE.test(f) && !isTest(f)))].sort();
  const found = new Map();
  const note = (file, text) => { const m = INPUT.exec(text); if (m && !found.has(file)) found.set(file, label(m)); };
  // Only UI source files (a pathspec keeps big lockfiles and assets out of the buffer); headers only before the first @@.
  let file = null, header = false;
  for (const l of (gitq(dir, ['diff', '-U0', base, '--', ...UI_EXT.map(e => `*.${e}`)]) ?? '').split('\n')) {
    if (l.startsWith('diff --git ')) { header = true; file = null; continue; }
    if (header && l.startsWith('+++ ')) { file = l.slice(4).replace(/\t$/, '').replace(/^b\//, ''); continue; }
    if (l.startsWith('@@')) { header = false; continue; }
    if (!header && file && l.startsWith('+') && UI_CODE.test(file) && !isTest(file)) note(file, l.slice(1));
  }
  for (const f of untracked.filter(f => UI_CODE.test(f) && !isTest(f))) {
    let text = '';
    try { text = fs.readFileSync(path.join(dir, f), 'utf8'); } catch { continue; } // a dangling link or unreadable file: skip it
    for (const l of text.split('\n')) note(f, l);
  }
  return { pages, input: [...found].map(([f, what]) => ({ file: f, what })).sort((a, b) => a.file.localeCompare(b.file)) };
}

function browserHint(sig) {
  if (!sig.pages.length && !sig.input.length) return null;
  const parts = [...sig.pages.slice(0, 3).map(p => `new page: ${p}`), ...sig.input.slice(0, 3).map(x => `input handling: ${x.file} (${x.what})`)];
  const more = sig.pages.length + sig.input.length - parts.length;
  return { id: 'H:browser', level: 'ADVISORY', what: 'a browser check is worth it (new screen or input handling); it runs only if you ask', detail: parts.join('; ') + (more > 0 ? `; +${more} more` : ''), source: 'browser-hint' };
}

// Keep only readable error lines from a failing command: no ANSI codes, box drawing or code excerpts.
export function failureDetail(out) {
  const lines = String(out ?? '').replace(/\x1b\[[0-9;]*m/g, '').split(/\r?\n/).map(l => l.trim())
    .filter(l => l && !/^[\u2500-\u257f\u23af|^~\s]+$/.test(l) && !/^\d+\|/.test(l) && !/^\|/.test(l) && !/^>/.test(l));
  const pick = lines.filter(l => /(error|fail|throw|expected|cannot|not )/i.test(l));
  const text = (pick.length ? pick : lines).slice(-3).join(' / ');
  return text.length > 200 ? text.slice(0, 197) + '...' : text;
}

// ---------- docs sync (build-readiness design D5; spec: docs-sync) ----------

const PLANNING = ['proposal.md', 'design.md', 'tasks.md', 'specs'];
// The docs themselves: ticking boxes in tasks.md is progress, not a docs update.
const DOCS = ['proposal.md', 'design.md', 'specs'];

/** List items under apply-receipt headings about rulings, visible changes or decisions. */
export function receiptItems(text) {
  const items = [];
  let on = false;
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const h = /^#{1,4}\s+(.+)$/.exec(raw);
    if (h) { on = /ruling|visible change|decision/i.test(h[1]); continue; }
    const m = on && /^\s*(?:[-*]|\d+\.)\s+(.+)$/.exec(raw);
    if (m && !/^\s{2,}/.test(raw)) items.push(m[1].replace(/\*\*/g, '').trim());
  }
  return items;
}

/** A package name as a whole word in lowercased text: "ms" isn't named by "items", nor "react" by "reaction". */
export function namedIn(text, name) {
  const n = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9@/._-])${n}(?![a-z0-9/_-])`).test(text);
}

function depsAt(text) {
  try { const p = JSON.parse(text); return { ...(p.dependencies ?? {}), ...(p.devDependencies ?? {}) }; } catch { return null; }
}

/** Read-only signals for the docs sync: when the docs stopped, what the build recorded, dependency changes. */
export function docsScan({ dir, change }) {
  const cdir = changeDir(dir, change);
  const rel = `openspec/changes/${change}`;
  const last = git(dir, ['log', '-1', '--format=%h %cs', '--', ...DOCS.map(p => `${rel}/${p}`)]);
  const [hash, date] = last ? last.split(' ') : [null, null];
  const since = hash ? git(dir, ['log', '--format=%h', `${hash}..HEAD`, '--', '.', ':(exclude)openspec', ':(exclude,glob)**/*.md']) : null;
  let receipt = null;
  try { receipt = receiptItems(fs.readFileSync(path.join(cdir, 'apply.md'), 'utf8')); } catch { /* no receipt */ }

  // Merge-base HEAD itself (on main, or a branch already merged): compare with the change's start instead (any branch).
  let base = baseCommit(dir, change);
  if (base && base === git(dir, ['rev-parse', 'HEAD'])) base = changeStart(dir, change) ?? base;
  const before = base ? (depsAt(git(dir, ['show', `${base}:package.json`]) ?? '') ?? {}) : null;
  let now = null;
  try { now = depsAt(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); } catch { /* no package.json */ }
  let deps = null;
  if (now && before) {
    const plan = PLANNING.flatMap(p => {
      const f = path.join(cdir, p);
      try { return fs.statSync(f).isDirectory() ? fs.readdirSync(f, { recursive: true }).filter(x => String(x).endsWith('.md')).map(x => fs.readFileSync(path.join(f, String(x)), 'utf8')) : [fs.readFileSync(f, 'utf8')]; } catch { return []; }
    }).join('\n').toLowerCase();
    const added = Object.keys(now).filter(k => !(k in before)).sort();
    deps = {
      added: added.map(name => ({ name, planned: namedIn(plan, name) })),
      removed: Object.keys(before).filter(k => !(k in now)).sort(),
    };
  }
  return {
    change,
    docsUpdated: hash ? { commit: hash, date } : null,
    codeCommitsSince: since == null ? null : since.split('\n').filter(Boolean).length,
    receipt,
    deps,
  };
}

export function setDocsSync({ dir, change, proposed = 0, written = 0, declined = 0, leftOut = 0, unplanned = [] }) {
  const n = v => { const x = Number(v ?? 0); if (!Number.isInteger(x) || x < 0) throw new Error('counts must be whole numbers ≥ 0'); return x; };
  const file = reportPath(dir, change);
  const state = readState(file);
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  const s = docsScan({ dir, change });
  const sorted = n(proposed) + n(leftOut);
  if (s.receipt && sorted < s.receipt.length) {
    throw new Error(`the apply receipt has ${s.receipt.length} items but proposed + left out = ${sorted}: sort every item (a visible change is a behavior, never left out), then re-run`);
  }
  state.docsSync = {
    date: today(), docsUpdated: s.docsUpdated, codeCommitsSince: s.codeCommitsSince, receipt: s.receipt != null,
    proposed: n(proposed), written: n(written), declined: n(declined), leftOut: n(leftOut),
    unplanned: (Array.isArray(unplanned) ? unplanned : String(unplanned ?? '').split(',')).map(x => String(x).trim()).filter(Boolean),
  };
  // The docs sync can open decisions: refresh their line here, so it needs no new test run (faster-verify D6).
  state.items = state.items.filter(i => i.id !== 'O:decisions');
  const open = openLine(decisionStatus({ dir, change }));
  if (open) state.items.push({ id: 'O:decisions', level: 'ADVISORY', what: open, detail: `openspec/changes/${change}/decisions.md`, source: 'decisions' });
  return save(file, state);
}

// ---------- safeguards and scenarios (build-safeguards design D6, D7) ----------


/** The change's Safeguards (design.md), or null when there is no section. */
export function safeguardsOf(dir, change) {
  try {
    return parseSafeguards(fs.readFileSync(path.join(changeDir(dir, change), 'design.md'), 'utf8'));
  } catch { return null; }
}
// Verify follows the user's choice in design.md, not the ratings (decided at verify, 2026-10-18).
const weighted = sg => chose(sg, 'security-weighted');
const wantsOk = sg => chose(sg, 'user-ok');

function specFilesUnder(root, rel = '') {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap(e => {
    const r = rel ? `${rel}/${e.name}` : e.name;
    return e.isDirectory() ? specFilesUnder(root, r) : e.name === 'spec.md' ? [r] : [];
  });
}

/** Scenarios of the change's delta specs (ADDED and MODIFIED), as "<capability>: <scenario>". */
export function deltaScenarios(dir, change) {
  const root = path.join(changeDir(dir, change), 'specs');
  const out = [];
  for (const rel of specFilesUnder(root)) {
    const cap = path.posix.dirname(rel);
    let removed = false;
    for (const line of fs.readFileSync(path.join(root, rel), 'utf8').split(/\r?\n/)) {
      const h = /^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements/.exec(line);
      if (h) { removed = h[1] === 'REMOVED' || h[1] === 'RENAMED'; continue; }
      const m = /^#### Scenario:\s*(.+?)\s*$/.exec(line);
      if (m && !removed) out.push({ capability: cap, scenario: m[1], name: `${cap}: ${m[1]}` });
    }
  }
  return out;
}

/**
 * Requirement counts per delta header across a change's `specs/` folder (change-reports D3): { capabilities,
 * added, modified, removed, renamed }. A RENAMED pair (`- FROM:` / `- TO:`) counts once, by its FROM line.
 */
export function deltaRequirements(specsRoot) {
  const out = { capabilities: [], added: 0, modified: 0, removed: 0, renamed: 0 };
  for (const rel of specFilesUnder(specsRoot).sort()) {
    out.capabilities.push(path.posix.dirname(rel));
    let kind = null, fence = null;
    for (const line of fs.readFileSync(path.join(specsRoot, rel), 'utf8').split(/\r?\n/)) {
      // A heading inside a fenced code block is an example, not a requirement.
      const f = /^\s*(```|~~~)/.exec(line);
      if (fence) { if (line.trim().startsWith(fence)) fence = null; continue; }
      if (f) { fence = f[1]; continue; }
      const h = /^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements/.exec(line);
      if (h) { kind = h[1].toLowerCase(); continue; }
      if (/^## /.test(line)) { kind = null; continue; }
      if (!kind) continue;
      if (kind === 'renamed' ? /^\s*-\s*FROM:/.test(line) : /^### Requirement:/.test(line)) out[kind]++;
    }
  }
  return out;
}

/** Test titles in a (lowercased) test file: the first string given to test/it/describe, with .only/.skip and the table
 *  form .each(table)('title'); escapes like \' are read as the character; tests inside comments don't count. */
const TITLE = /(?<![\w.$])(?:test|it|describe)(?:\.\w+(?:\s*\((?:[^()]|\([^()]*\))*\))?)*\s*\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
export function testTitles(text) {
  return [...withoutComments(text).matchAll(TITLE)].map(m => m[2].replace(/\\(.)/g, '$1'));
}

/** JavaScript text with // and /* *\/ comments blanked out; strings are kept as they are. */
function withoutComments(text) {
  let out = '', q = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { out += c; if (c === '\\') out += text[++i] ?? ''; else if (c === q) q = null; continue; }
    if (c === '\\') { out += c + (text[++i] ?? ''); continue; } // an escape in a regex literal, e.g. /\/\//
    if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i++; out += '\n'; continue; }
    if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? text.length : e + 1; out += ' '; continue; }
    // ' and " strings end on their line; a lone one (in a regex literal, say) isn't a string.
    if (c === '`' || ((c === '"' || c === "'") && text.slice(i + 1, (text.indexOf('\n', i) + 1 || text.length + 1) - 1).includes(c))) q = c;
    out += c;
  }
  return out;
}

/** A scenario name as whole words in lowercased text: "cancel" isn't named by "cancellation" (github-issue-fixes D3). */
const wholeWords = (text, name) => new RegExp(`(?<![a-z0-9])${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`).test(text);

/**
 * Each scenario with how it's checked (spec: quality-gates "Scenario-to-test check"): `named` when a test title has
 * "<capability>: <scenario>", or the bare name in a test file the change touched, `maybe` when the name is only elsewhere,
 * a recorded test or hand check, or missing.
 */
export function scenarioCheck(dir, change, recorded = {}) {
  const tracked = [...(git(dir, ['ls-files']) ?? '').split('\n'), ...(git(dir, ['ls-files', '--others', '--exclude-standard']) ?? '').split('\n')].filter(Boolean);
  // Only real test files count (*.test.*, *.spec.*), not fixtures or data under tests/.
  const touched = new Set(changedFiles(dir, change));
  const tests = [...new Set(tracked)].filter(f => /\.(test|spec)\.[cm]?[jt]sx?$/.test(f)).filter(f => !f.startsWith('openspec/'))
    .map(f => { let text = ''; try { text = fs.readFileSync(path.join(dir, f), 'utf8').toLowerCase(); } catch { /* unreadable: no match */ } return { f, text, titles: testTitles(text) }; })
    .sort((a, b) => touched.has(b.f) - touched.has(a.f));
  return deltaScenarios(dir, change).map(sc => {
    const rec = recorded[sc.name];
    if (rec) return { ...sc, status: rec.byHand ? 'by-hand' : 'recorded', test: rec.test ?? null, note: rec.note ?? '' };
    // "<capability>: <scenario>" in a title names it anywhere. The bare name only in a test the change touched: common
    // names ("Keyboard", "Back to Default") match unrelated tests elsewhere (design-system trial on Acme).
    const full = `${sc.capability}: ${sc.scenario}`;
    const hit = tests.find(t => t.titles.some(title => wholeWords(title, full)))
      ?? tests.find(t => touched.has(t.f) && t.titles.some(title => wholeWords(title, sc.scenario)));
    if (hit) return { ...sc, status: 'named', test: hit.f };
    const maybe = tests.find(t => wholeWords(t.text, sc.scenario));
    return { ...sc, status: maybe ? 'maybe' : 'missing', test: maybe ? maybe.f : null };
  });
}

// ---------- report state ----------

export function readState(file) {
  try { const m = DATA.exec(fs.readFileSync(file, 'utf8')); return m ? JSON.parse(m[1]) : null; } catch { return null; }
}

export function result(state) {
  if (state.running) return 'running';
  const hard = state.items.filter(i => i.level === 'HARD');
  if (!hard.length) return 'pass';
  return hard.every(i => state.overrides.some(o => o.item === i.id)) ? 'overridden' : 'fail';
}

const esc = s => String(s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

export const REVIEW_HOW = ['ran', 'substitute', 'skipped'];

// ---------- security review need (faster-verify D4; spec: quality-gates "Security review only for risky changes") ----------

// Login and sessions, permissions, stored data, uploads, the API, middleware, env files, payments, browser security,
// admin pages, CI and deploy files: by path, one segment or file-name word at a time. Widen it here when a risky file
// name slips through (security-trigger-wider D1).
const WORD = '(?:^|[/._-])';
const END = '(?:[/._-]|$)';
export const SECURITY_PATHS = new RegExp([
  `${WORD}(?:auth|oauth|login|logout|signin|signup|sign-in|sign-up|session|sessions|password|passwords|token|permission|permissions|role|roles|acl|rls|polic(?:y|ies)|middleware)${END}`,
  `${WORD}(?:db|database|schema|migrations?|storage|supabase|prisma|drizzle|sql|upload|uploads)${END}`,
  `${WORD}(?:api|server|actions|env)${END}`,
  `${WORD}(?:payments?|billing|stripe|checkout|webhooks?|cookies?|cors|csrf|jwt|crypto|security|admin)${END}`,
  `(?:^|/)\\.github/workflows/`,
  `(?:^|/)(?:[^/]*[._-])?dockerfile(?:[._-][^/]*)?$`,
  `(?:^|/)(?:docker-)?compose(?:[._-][^/]*)?\\.ya?ml$`,
  `(?:^|/)route\\.[cm]?[jt]sx?$`,
  `(?:^|/)\\.env`,
].join('|'));
const NOT_REVIEWED = /^(openspec|knowledge|\.claude|\.impeccable)\/|\.md$/;
// Only real test files: a live route under app/api/test/ is still an API route (spec review of group 3).
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$|(^|\/)__tests__\/|^(tests?|e2e|cypress)\//;
/** A path as words: camelCase and PascalCase split (useAuth -> use-auth), route groups and SvelteKit marks as folders. */
const words = f => f.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[()[\]+@]/g, '/').toLowerCase();

/** Is the security review needed for these changed files and Safeguards? { needed, why } (D4). An empty list means
 *  the files couldn't be told (no git, or nothing found), so it's needed: a missed review is the costly mistake. */
export function securityNeed(changed, safeguards, { newPackages = [], riskyCode = [] } = {}) {
  if (!changed.length) return { needed: true, why: "couldn't tell which files the change touches" };
  const files = changed.filter(f => !NOT_REVIEWED.test(f) && !TEST_FILE.test(f) && SECURITY_PATHS.test(words(f)));
  const high = safeguards?.ratings?.safety?.level === 'high';
  const list = xs => `${xs.slice(0, 5).join(', ')}${xs.length > 5 ? ` and ${xs.length - 5} more` : ''}`;
  const unreadable = newPackages.filter(x => x.startsWith("couldn't read "));
  const added = newPackages.filter(x => !x.startsWith("couldn't read "));
  // One reason line, kinds in a fixed order, parts split by full stops (security-trigger-wider D4).
  const why = [
    ...(high ? ['safety rated high'] : []),
    ...(files.length ? [list(files)] : []),
    ...(added.length ? [`new package: ${list(added)}`] : []),
    ...unreadable,
    ...(riskyCode.length ? [`risky code: ${list(riskyCode)}`] : []),
  ];
  if (why.length) return { needed: true, why: why.join('. ') };
  return { needed: false, why: 'no risky files, no new packages, no risky code' };
}

// Every dependency list npm installs from (D2). A package moved from one list to another is not new.
const DEP_KEYS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const depNames = pkg => new Set(DEP_KEYS.flatMap(k => Object.keys(pkg?.[k] ?? {})));
/** The repo's top folder: changed paths are relative to it, also when the project sits in a subfolder (review C3). */
const topOf = dir => git(dir, ['rev-parse', '--show-toplevel']) ?? dir;
/** A regular file's text, or null for a symlink, a folder or a device (review S2). Throws ENOENT when it's gone. */
function readPlain(file, max = Infinity) {
  const st = fs.lstatSync(file);
  if (!st.isFile()) return null;
  if (st.size > max) return { tooBig: true };
  return { text: fs.readFileSync(file, 'utf8') };
}

/** Dependencies added to any changed package.json since the base commit (D2), HEAD when there is none (review C6).
 *  A version bump is not new. Unreadable JSON, or a package.json that isn't a plain file, gives one "couldn't read"
 *  entry, so the review is needed (a missed review is the costly one). */
export function newPackages(dir, change, changed, base = baseCommit(dir, change)) {
  const top = topOf(dir);
  const out = [];
  for (const f of changed.filter(f => /(^|\/)package\.json$/.test(f) && !/(^|\/)node_modules\//.test(f))) {
    let now;
    try {
      const r = readPlain(path.join(top, f));
      if (!r) { out.push(`couldn't read ${f}`); continue; }
      now = JSON.parse(r.text);
    } catch (e) { if (e.code !== 'ENOENT') out.push(`couldn't read ${f}`); continue; } // ENOENT: deleted by the change
    const before = git(top, ['show', `${base ?? 'HEAD'}:${f}`]);
    let old = new Set();
    if (before != null) { try { old = depNames(JSON.parse(before)); } catch { out.push(`couldn't read ${f}`); continue; } }
    for (const n of depNames(now)) if (!old.has(n)) out.push(n);
  }
  return [...new Set(out)].sort();
}

// Risky code in added lines (D3). Bare exec( is left out: regex.exec( is everywhere, and child_process catches the
// import that shell commands need.
const RISKY = /child_process|execSync\s*\(|spawnSync\s*\(|\beval\s*\(|new\s+Function\s*\(|innerHTML|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML|document\.write\s*\(/g;
const NOT_SCANNED = /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?)$|\.(md|mdx|txt|lock|svg|png|jpe?g|gif|webp|ico|pdf)$/i;
const MAX_NEW_FILE = 200 * 1024;
/** A pattern as the reason names it: one space inside, none before the bracket (review V1). */
const patternName = m => m.replace(/\s+/g, ' ').replace(/\s*\($/, '(');
/** A path from a diff header: quotes and C escapes undone (git quotes unusual names), the b/ prefix dropped. */
function headerPath(raw) {
  let s = raw.trim();
  if (s.startsWith('"') && s.endsWith('"')) {
    const bytes = [];
    for (let i = 1; i < s.length - 1; i++) {
      if (s[i] === '\\' && /[0-7]{3}/.test(s.slice(i + 1, i + 4))) { bytes.push(parseInt(s.slice(i + 1, i + 4), 8)); i += 3; }
      else if (s[i] === '\\') { const c = s[++i]; bytes.push(...Buffer.from(({ n: '\n', t: '\t', '"': '"', '\\': '\\' })[c] ?? c)); }
      else bytes.push(...Buffer.from(s[i]));
    }
    s = Buffer.from(bytes).toString('utf8');
  }
  return s === '/dev/null' ? null : s.replace(/^b\//, '');
}

/** "<pattern> in <file>" for each risky pattern in the lines a change adds to its code files, committed or not, and in
 *  its untracked code files (D3). Removed lines, tests, Markdown, lockfiles and the plan folders don't count. When git
 *  can't give the diff (too big, a bad base), it says so instead of "nothing found" (review C1). */
export function riskyCode(dir, change, changed, base = baseCommit(dir, change)) {
  const files = changed.filter(f => !NOT_REVIEWED.test(f) && !TEST_FILE.test(f) && !NOT_SCANNED.test(f));
  if (!files.length) return [];
  const top = topOf(dir);
  const wanted = new Set(files);
  const found = new Map();
  const add = (f, line) => { for (const m of line.matchAll(RISKY)) (found.get(f) ?? found.set(f, new Set()).get(f)).add(patternName(m[0])); };
  // The whole diff, no paths on the command line (long lists fail on Windows, and paths are pathspecs: review C1, S1),
  // with fixed prefixes and unquoted names whatever the user's git config says (review C2).
  const diff = git(top, ['-c', 'core.quotePath=false', 'diff', '-U0', '--no-color', '--no-ext-diff', '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/', base ?? 'HEAD']);
  if (diff == null) return ["couldn't scan the added lines"];
  // A "+++ " line is a file header only between "diff --git" and the first "@@" (review C4).
  let cur = null, header = false;
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) { header = true; cur = null; continue; }
    if (header && line.startsWith('+++ ')) { const f = headerPath(line.slice(4)); cur = f && wanted.has(f) ? f : null; continue; }
    if (line.startsWith('@@')) { header = false; continue; }
    if (!header && cur && line.startsWith('+')) add(cur, line.slice(1));
  }
  const untracked = new Set((git(top, ['-c', 'core.quotePath=false', 'ls-files', '--others', '--exclude-standard']) ?? '').split('\n').map(s => s.trim()).filter(Boolean));
  const tooBig = [];
  for (const f of files.filter(f => untracked.has(f))) {
    try {
      const r = readPlain(path.join(top, f), MAX_NEW_FILE);
      if (r?.tooBig) tooBig.push(`${f} too big to scan`); // named, never skipped in silence (review C5)
      else if (r) for (const line of r.text.split('\n')) add(f, line);
    } catch { /* gone */ }
  }
  return [...files.flatMap(f => [...(found.get(f) ?? [])].map(p => `${p} in ${f}`)), ...tooBig];
}

/** Review rows for the report, plus advisory items when a review is missing or skipped (never HARD). */
export function reviewItems(state) {
  const out = [];
  for (const src of ['security', 'code', ...(chose(state.safeguards, 'spec-review') ? ['spec'] : []), ...(chose(state.safeguards, 'ui-review') ? ['ui'] : [])]) {
    const r = state.reviews?.[src];
    if (!r) out.push({ id: `R:${src}`, level: 'ADVISORY', what: `${src} review not recorded (did it run?)`, ...(src === 'security' && state.securityNeed?.needed ? { detail: `needed: ${state.securityNeed.why}` } : {}), source: 'review' });
    else if (r.how === 'skipped') out.push({ id: `R:${src}`, level: 'ADVISORY', what: `${src} review skipped`, detail: r.note, source: 'review' });
  }
  return out;
}

// The design check rides on the UI review (design-system design D5), so the line says it didn't run either
// (quality-gates "UI review dropped").
export const UI_NOT_CHOSEN = "ui review: not chosen, so the design check didn't run either";

function safeguardsSection(state) {
  const sg = state.safeguards;
  // "ui review: not chosen" only where a UI review could apply (a web-ui project).
  if (!sg) return ['## Safeguards', '', 'None chosen (no Safeguards section in design.md): verify as usual.', '', 'review against the spec: not chosen', '', ...(state.webUi ? [UI_NOT_CHOSEN, ''] : [])];
  const r = sg.ratings ?? {};
  return ['## Safeguards', '',
    `reach ${r.reach?.level ?? '?'}, undo ${r.undo?.level ?? '?'}, safety ${r.safety?.level ?? '?'}; chosen: ${(sg.chosen ?? []).map(c => c === 'subagents' ? 'subagents (no longer used)' : c).join(', ') || 'none'}`,
    ...(chose(sg, 'spec-review') ? [] : ['', 'review against the spec: not chosen']),
    ...(chose(sg, 'ui-review') || !state.webUi ? [] : ['', UI_NOT_CHOSEN]),
    ...(wantsOk(sg) ? ['', `your OK before merge: ${state.ok ? `given ${state.ok.date}${state.ok.note ? ` (${esc(state.ok.note)})` : ''}` : 'not yet'}`] : []), ''];
}

function scenariosSection(list) {
  if (!list) return [];
  const n = k => list.filter(x => x.status === k).length;
  // `maybe` counts with the tested ones, and the line says how many (user's choice, github-issue-fixes D2).
  const maybe = n('maybe') ? ` (${n('maybe')} maybe)` : '';
  const by = x => x.status === 'missing' ? 'no test' : x.status === 'by-hand' ? `by hand: ${esc(x.note)}` : x.status === 'maybe' ? `maybe: ${x.test} (name not in a test title)` : x.test;
  return ['## Scenarios', '', `${list.length} scenario(s): ${n('named') + n('recorded') + n('maybe')} with a test${maybe}, ${n('by-hand')} checked by hand, ${n('missing')} without a test`, '',
    ...(list.length ? ['| Scenario | Checked by |', '|---|---|', ...list.map(x => `| ${esc(x.name)} | ${by(x)} |`), ''] : [])];
}

function docsSection(d) {
  if (!d) return ['## Docs sync', '', 'Not run yet.', ''];
  return [
    '## Docs sync', '',
    `docs last updated: ${d.docsUpdated ? `${d.docsUpdated.date} (${d.docsUpdated.commit})` : 'never committed'}; code commits since: ${d.codeCommitsSince ?? 'unknown'}${d.receipt ? '' : '; no apply receipt'}  (date: ${d.date})`, '',
    '| Proposed | Written | Declined | Left out |', '|---|---|---|---|', `| ${d.proposed} | ${d.written} | ${d.declined} | ${d.leftOut} |`, '',
    `unplanned dependencies: ${d.unplanned.length ? d.unplanned.join(', ') : 'none'}`, '',
  ];
}

/** What a test row says after its result: a first failure on the same code (so a flaky test stays visible), and reuse. */
const rowNote = t => `${t.result === 'pass' && t.failedFirst ? ` (${t.failedFirst} first, passed on a repeat: same code)` : ''}${t.reused ? ` (reused from ${t.reused}: same code)` : ''}`;

export function render(state) {
  state.result = result(state);
  const hard = state.items.filter(i => i.level === 'HARD');
  const adv = [...reviewItems(state), ...state.items.filter(i => i.level === 'ADVISORY')];
  const rv = src => { const r = state.reviews?.[src]; return `| ${src} | ${r ? r.how : 'not recorded'} | ${esc(r?.note ?? '')} |`; };
  const row = i => `| ${i.id} | ${esc(i.what)} | ${esc(i.detail ?? '')} |`;
  const L = [
    `# Verify: ${state.change}`, '',
    `result: ${state.result}`, `date: ${state.date}`, `commit: ${state.commit}`, `type: ${state.type}`, '',
    '## Tests', '', '| Script | Required | Result |', '|---|---|---|',
    ...(state.offers ?? []).map(o => `| ${o.script} | - | not run: worth running for this change (${esc(o.why)}). Run verify with --with ${o.script} on a yes |`), ...(state.running ? [`| - | - | running since ${state.running.started ?? '?'} (if the run was stopped, run verify again) |`] : []), ...(state.tests.length ? state.tests.map(t => `| ${t.script} | ${t.required ? 'yes' : 'no'} | ${t.result}${rowNote(t)} |`) : ['| - | - | no test commands in the policy |']), '',
    '## Reviews', '', '| Review | How | Note |', '|---|---|---|', rv('security'), rv('code'), ...(chose(state.safeguards, 'spec-review') ? [rv('spec')] : []), ...(chose(state.safeguards, 'ui-review') ? [rv('ui')] : []), '',
    ...safeguardsSection(state),
    ...scenariosSection(state.scenarioCheck),
    ...(state.browser ? ['## Browser check (on request)', '', `result: ${state.browser.result}  (date: ${state.browser.date})`, '', ...(state.browser.shots.length ? ['Screenshots:', ...state.browser.shots.map(s => `- ${s}`), ''] : [])] : []),
    ...docsSection(state.docsSync),
    '## HARD (blocks archive)', '', ...(hard.length ? ['| Id | Item | Detail |', '|---|---|---|', ...hard.map(row)] : ['None.']), '',
    '## ADVISORY (your call)', '', ...(adv.length ? ['| Id | Item | Detail |', '|---|---|---|', ...adv.map(row)] : ['None.']), '',
    '## Overrides', '', ...(state.overrides.length ? ['| Item | Reason | Date |', '|---|---|---|', ...state.overrides.map(o => `| ${o.item} | ${esc(o.reason)} | ${o.date} |`)] : ['None.']), '',
    ...(state.resolved?.length ? ['## Resolved', '', '| Id | Item | Note | Date |', '|---|---|---|---|', ...state.resolved.map(r => `| ${r.item} | ${esc(r.what)}${r.detail ? ` - ${esc(r.detail)}` : ''} | ${esc(r.note)} | ${r.date} |`), ''] : []),
    ...(state.kept?.length ? ['## Kept (your call)', '', '| Id | Item | Reason | Date |', '|---|---|---|---|', ...state.kept.map(k => `| ${k.item} | ${esc(k.what)}${k.detail ? ` - ${esc(k.detail)}` : ''} | ${esc(k.reason)} | ${k.date} |`), ''] : []),
    `<!-- kit-verify-data ${JSON.stringify(state).replace(/-->/g, '--\\u003e')} -->`, '',
  ];
  return L.join('\n');
}

const reportPath = (dir, change) => path.join(changeDir(dir, change), 'verify.md');
const save = (file, state) => { fs.writeFileSync(file, render(state)); return state; };

// ---------- commands ----------

/** A verify.md the kit didn't write (e.g. another tool's) is renamed, never overwritten. Returns its new path or null. */
function keepForeignReport(file) {
  if (!fs.existsSync(file) || readState(file)) return null;
  // The kit's own report with broken data (merge conflict, hand edit) isn't foreign: stop rather than drop its overrides.
  if (fs.readFileSync(file, 'utf8').includes('<!-- kit-verify-data')) throw new Error(`${posix(file)} is a kit report but its data can't be read (merge conflict or hand edit?): fix it from git, then re-run`);
  let n = 1, to;
  do to = file.replace(/verify\.md$/, n === 1 ? 'verify-earlier.md' : `verify-earlier-${n}.md`), n++;
  while (fs.existsSync(to));
  fs.renameSync(file, to);
  return to;
}

/** The HARD item a report carries while its tests run, so a stopped run never passes (faster-verify D1). */
export const RUNNING_ITEM = { id: 'T:running', level: 'HARD', what: "the tests haven't finished: if the run was stopped, run verify again", source: 'tests' };

/**
 * The policy's commands for this project (faster-verify D3): `also` names the same script under other names (the
 * first one package.json has wins), `when` is always (default), present (only when the project has it) or offered
 * (only when named in `withScripts`). Each: { script (the name to run), name (the policy's), required, missing, skip }.
 */
export function plannedCommands(policy, scripts, withScripts = []) {
  return (policy.tests ?? []).map(t => {
    const when = t.when ?? 'always';
    const found = [t.script, ...(t.also ?? [])].find(n => Object.hasOwn(scripts, n));
    const skip = (when === 'present' && !found) || (when === 'offered' && (!found || !withScripts.includes(t.script)));
    return { script: found ?? t.script, name: t.script, required: !!t.required, when, missing: !found, skip };
  });
}

// Files whose change can break a production build that the tests pass: config and package files (faster-verify D3).
const CONFIG = /(^|\/)([^/]*\.config\.[^/]+|tsconfig[^/]*\.json|package\.json)$/;

/** Why the build is worth offering for this change: dependencies added, config files or pages changed. [] when none. */
export function buildSignals(dir, change) {
  const changed = changedFiles(dir, change);
  const why = [];
  const added = docsScan({ dir, change }).deps?.added?.map(d => d.name) ?? [];
  if (added.length) why.push(`adds ${added.slice(0, 3).join(', ')}${added.length > 3 ? ` and ${added.length - 3} more` : ''}`);
  const config = changed.filter(f => CONFIG.test(f) && !(f.endsWith('package.json') && added.length));
  if (config.length) why.push(`changes ${config.slice(0, 3).join(', ')}`);
  const pages = changed.filter(f => PAGE.test(f) && !isTest(f));
  if (pages.length) why.push(`changes page ${pages.slice(0, 3).join(', ')}${pages.length > 3 ? ` and ${pages.length - 3} more` : ''}`);
  return why;
}

/**
 * This machine's own record of the last finished run (verify S1, S2): the code it ran on, its test rows and test items,
 * and the offered commands the user said yes to. Kept in `.kit-tmp/` (git-ignored), because verify.md is committed
 * and anyone with the branch could write a pass into it. A record that git tracks is not trusted.
 */
const localFile = (dir, change) => path.join(dir, '.kit-tmp', `verify-${change}.json`);
function readLocal(dir, change) {
  if (git(dir, ['ls-files', '--', '.kit-tmp'])) return null;
  try { const r = JSON.parse(fs.readFileSync(localFile(dir, change), 'utf8')); return r && typeof r === 'object' ? r : null; } catch { return null; }
}
function writeLocal(dir, change, data) {
  try {
    fs.mkdirSync(path.join(dir, '.kit-tmp'), { recursive: true });
    const ignore = path.join(dir, '.kit-tmp', '.gitignore');
    if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '*\n');
    fs.writeFileSync(localFile(dir, change), JSON.stringify(data, null, 2) + '\n');
  } catch { /* no record: the next run runs the tests again */ }
}

/** The last run's test rows when this machine ran them on the same code, else []. Only the local record counts, never
 *  the committed report alone (verify S1). The caller reuses the passes and runs the rest (verify-repeat-failed-only). */
function rowsOnSameCode(local, code) {
  return local && code && local.code === code && Array.isArray(local.tests) ? local.tests : [];
}

/** How a script first went wrong on this code: 'failed', 'ran out of time', or undefined when it never did. */
function firstFailure(row) {
  if (!row || row.failedFirst) return row?.failedFirst;
  return row.result.startsWith('fail') ? 'failed' : row.result.startsWith('ran out') ? 'ran out of time' : undefined;
}

/** Is another verify run going? Its process is alive and it started less than a day ago (a stopped run's id may be reused). */
function otherRun(running) {
  if (!running?.pid || running.pid === process.pid || Date.now() - Date.parse(running.started ?? 0) > 864e5) return false;
  try { process.kill(running.pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

export function runVerify({ dir, change, registry = loadRegistry(), run = defaultRun, fresh = false, withScripts = [], skipScripts = [], wait = false, onWait, beforeStart = null, beforeFinish = null }) {
  const file = reportPath(dir, change);
  const kept = keepForeignReport(file);
  const prev = readState(file);
  if (otherRun(prev?.running)) throw new Error(`another verify run is going for ${change} (process ${prev.running.pid}, started ${prev.running.started}): wait for it to finish`);
  const local = readLocal(dir, change);
  // A command that failed can't be skipped away: that would turn a HARD failure into a pass (spec review of group 2).
  for (const s of skipScripts) {
    if ((prev?.items ?? []).some(i => i.id === `T:${s}` && i.level === 'HARD') && !(prev?.overrides ?? []).some(o => o.item === `T:${s}`)) throw new Error(`${s} failed on the last run, so it can't be skipped: fix it and run again, or override T:${s} with a reason`);
  }
  const type = projectType(dir);
  const policy = policyFor(registry, type);
  // The security need is known before the tests start: an old "not needed" must not stand while they run (spec
  // review of group 3), and a copy-only change shows "not needed" at once, so no review is run mid-run (verify V1).
  const startFiles = changedFiles(dir, change);
  const startBase = baseCommit(dir, change);
  const security = securityNeed([...startFiles, ...ignoredEnvFiles(dir, change)], safeguardsOf(dir, change), { newPackages: newPackages(dir, change, startFiles, startBase), riskyCode: riskyCode(dir, change, startFiles, startBase) });
  beforeStart?.();
  // Read again after the slow work, so a recording made meanwhile isn't lost (verify C1).
  const latest = readState(file) ?? prev;
  const reviews = { ...(latest?.reviews ?? {}) };
  if (security.needed && reviews.security?.how === 'not needed') delete reviews.security;
  if (!security.needed && !['ran', 'substitute'].includes(reviews.security?.how)) reviews.security = { how: 'not needed', note: security.why, date: today() };
  // Written before the first command, so reviews and findings can be recorded while the tests run (D1).
  save(file, { ...(latest ?? {}), change, date: today(), commit: latest?.commit ?? 'none', type, tests: latest?.tests ?? [], items: [...(latest?.items ?? []).filter(i => i.id !== RUNNING_ITEM.id && i.id !== 'T:error'), RUNNING_ITEM], overrides: latest?.overrides ?? [], reviews, securityNeed: security, running: { started: new Date().toISOString(), pid: process.pid } });
  // Seen by the other worktrees while the tests run. The report above is written before a wait, so recording works meanwhile.
  const slot = startTestRun(dir, change, { wait, onWait });
  if (slot.timedOut) console.error('waited an hour, starting now');
  const items = [], tests = [];
  let code, planned, wanted;
  try {
    // Taken after the wait and before the tests: the code they run on.
    const scripts = scriptsOf(dir);
    code = codeTree(dir) ?? undefined;
    const earlier = rowsOnSameCode(local, code);
    // A yes to an offered command sticks for the change on this machine, so a failed build isn't dropped by the next
    // run (D3). Read from the local record only: a committed report can't start the build (verify S2).
    wanted = [...new Set([...(local?.wanted ?? []), ...withScripts])].filter(s => !skipScripts.includes(s));
    planned = plannedCommands(policy, scripts, wanted);
    for (const t of planned) {
      const id = `T:${t.script}`;
      if (t.skip) continue;
      if (t.missing) {
        tests.push({ script: t.script, required: t.required, result: 'missing' });
        if (t.required) items.push({ id, level: policy.missing_required === 'hard' ? 'HARD' : 'ADVISORY', what: `required test script "${t.script}" is missing from package.json`, source: 'tests' });
        continue;
      }
      const before = earlier.find(x => x.script === t.script);
      const failedFirst = firstFailure(before);
      const first = failedFirst ? { failedFirst } : {};
      // Only a pass, and only under the same rule: a script that became required runs again (spec review of group 1).
      if (!fresh && before?.result === 'pass' && before.required === t.required) {
        tests.push({ script: t.script, required: t.required, result: 'pass', reused: before.reused ?? local.date, ...(typeof before.seconds === 'number' ? { seconds: before.seconds } : {}), ...first });
        continue;
      }
      const started = Date.now();
      const r = run(`npm run ${t.script}`, dir);
      const seconds = Math.round((Date.now() - started) / 1000); // read by /kit:health for the test time budget
      const level = t.required ? 'HARD' : 'ADVISORY';
      if (r.timedOut) {
        const ran = `ran out after ${TEST_TIMEOUT_MINUTES} min`, tail = failureDetail(r.out);
        tests.push({ script: t.script, required: t.required, result: ran, ...first });
        items.push({ id, level, what: `npm run ${t.script} ${ran} (not a test failure)`, detail: `To raise the limit, edit TEST_TIMEOUT_MINUTES in ${SELF} (a kit update resets it).${tail ? ` Last output: ${tail}` : ''}`, source: 'tests' });
        continue;
      }
      const ok = r.status === 0;
      tests.push({ script: t.script, required: t.required, result: ok ? 'pass' : `fail (exit ${r.status})`, seconds, ...first });
      if (!ok) items.push({ id, level, what: `npm run ${t.script} failed (exit ${r.status})`, detail: failureDetail(r.out), source: 'tests' });
    }
  } finally { slot.done(); }
  try {
    beforeFinish?.();
    const s = finishRun({ dir, change, file, kept, policy, type, tests, items, code, planned, withScripts: wanted, skipScripts });
    writeLocal(dir, change, { code, date: s.date, tests, items: s.items.filter(i => i.source === 'tests'), wanted });
    return s;
  } catch (e) {
    // An error after the tests is not a stopped run: say what went wrong, and block until a run finishes (verify X2).
    const cur = readState(file);
    if (cur) save(file, { ...cur, running: undefined, items: [...cur.items.filter(i => i.id !== RUNNING_ITEM.id && i.id !== 'T:error'), { id: 'T:error', level: 'HARD', what: `verify stopped with an error: ${e.message}`, detail: 'fix it and run verify again', source: 'tests' }] });
    throw e;
  }
}

/** A scenario recorded by hand or with a test, over what the run found (cheap: no file reads). */
const withRecorded = (check, recorded = {}) => check.map(sc => {
  const rec = recorded[sc.name];
  return rec ? { capability: sc.capability, scenario: sc.scenario, name: sc.name, status: rec.byHand ? 'by-hand' : 'recorded', test: rec.test ?? null, note: rec.note ?? '' } : sc;
});

/**
 * The end of a run: everything recorded while the tests ran is kept, and the run replaces only its own part (D1).
 * The slow work (git, test files, signals) is done first, and the report is read again just before it is saved,
 * so the window in which a recording could be lost is as short as it can be (spec review of group 1).
 */
function finishRun({ dir, change, file, kept, policy, type, tests, items, code, planned, withScripts, skipScripts }) {
  const changed = changedFiles(dir, change);
  for (const f of untestedFiles(dir, changed)) items.push({ id: `U:${f}`, level: 'ADVISORY', what: 'changed source file without a matching test', detail: f, source: 'untested' });
  (policy.advisory ?? []).forEach((a, n) => items.push({ id: `P${n + 1}`, level: 'ADVISORY', what: `policy check: ${a}`, source: 'policy' }));
  const open = openLine(decisionStatus({ dir, change }));
  if (open) items.push({ id: 'O:decisions', level: 'ADVISORY', what: open, detail: `openspec/changes/${change}/decisions.md`, source: 'decisions' });
  const safeguards = safeguardsOf(dir, change);
  const endBase = baseCommit(dir, change);
  const security = securityNeed([...changed, ...ignoredEnvFiles(dir, change)], safeguards, { newPackages: newPackages(dir, change, changed, endBase), riskyCode: riskyCode(dir, change, changed, endBase) });
  // The UI review judges against the project's design context: name what's missing and the command that writes it.
  if (chose(safeguards, 'ui-review')) {
    for (const [name, cmd] of [['PRODUCT.md', '/impeccable init'], ['DESIGN.md', '/impeccable document']]) {
      if (!fs.existsSync(path.join(dir, name))) items.push({ id: `M:${name}`, level: 'ADVISORY', what: `${name} is missing for the UI review: offer ${cmd} first`, source: 'ui-context' });
    }
  }
  const found = scenarioCheck(dir, change, {});
  const head = git(dir, ['rev-parse', '--short', 'HEAD']);
  const isWebUi = webUi(dir).webUi;
  const hint = isWebUi ? browserHint(browserSignals(dir, change)) : null;
  const build = planned.find(t => t.when === 'offered' && t.skip && !t.missing && t.name === 'build');
  const signals = build ? buildSignals(dir, change) : [];

  // From here on, nothing slow: read what was recorded meanwhile, then save.
  const prev = readState(file);
  // An offered command (the build) the user said no to is not offered again for this change; a yes (--with) clears that.
  const declined = [...new Set([...(prev?.declined ?? []), ...skipScripts])].filter(s => !withScripts.includes(s));
  const offers = signals.length && !declined.includes('build') ? [{ script: build.name, why: signals.join('; ') }] : [];
  const earlier = kept ? posix(path.relative(dir, kept)) : prev?.earlier;
  if (earlier) items.push({ id: 'E:report', level: 'ADVISORY', what: 'an earlier verify report (not the kit\'s) was kept; read it for open items', detail: earlier, source: 'earlier' });
  const scenarios = prev?.scenarios ?? {};
  const check = withRecorded(found, scenarios);
  for (const x of check.filter(c => c.status === 'missing')) items.push({ id: `N:${x.name}`, level: 'ADVISORY', what: 'scenario without a test', detail: x.name, source: 'scenarios' });
  for (const x of check.filter(c => c.status === 'maybe')) items.push({ id: `N:${x.name}`, level: 'ADVISORY', what: 'scenario test unclear (name only outside test titles)', detail: `${x.name} (${x.test})`, source: 'scenarios' });
  // Recommend, never run (browser-check-hint D4): web-ui only, and not once a browser check is recorded.
  // A check counts for the commit it was recorded at (older reports have none: they still count).
  const checked = prev?.browser && (!prev.browser.commit || prev.browser.commit === head);
  if (hint && !checked) items.push(hint);
  const ok = prev?.ok;
  if (wantsOk(safeguards) && !ok) items.push({ ...OK_ITEM });
  // Findings stay; a medium security finding is HARD when the change is high-risk (it may have become high since).
  // A kept medium security finding can't stay kept once the change is high-risk: it blocks again (spec review of group 4).
  const unkept = weighted(safeguards) ? (prev?.kept ?? []).filter(k => k.item.startsWith('S') && k.severity === 'medium') : [];
  const stillKept = (prev?.kept ?? []).filter(k => !unkept.includes(k));
  const findings = [...(prev?.items ?? []), ...unkept.map(k => ({ id: k.item, level: 'ADVISORY', what: k.what, detail: k.detail, source: 'security', severity: 'medium' }))].filter(i => RESOLVABLE.includes(i.source))
    .map(i => (i.source === 'security' && i.severity === 'medium' ? { ...i, level: weighted(safeguards) ? 'HARD' : 'ADVISORY' } : i));
  const all = [...items, ...findings];
  const overrides = (prev?.overrides ?? []).filter(o => all.some(i => i.id === o.item));
  // The security review: "not needed" is the run's call, never the agent's; a review that ran stays (D4).
  const reviews = { ...(prev?.reviews ?? {}) };
  if (!security.needed && !['ran', 'substitute'].includes(reviews.security?.how)) reviews.security = { how: 'not needed', note: security.why, date: today() };
  if (security.needed && reviews.security?.how === 'not needed') delete reviews.security;
  // Start from what was saved, so a field added later (reviews, OK, browser check...) survives a re-run (health check 2026-12-18).
  return save(file, { ...(prev ?? {}), kept: stillKept.length ? stillKept : undefined, running: undefined, offers: offers.length ? offers : undefined, wanted: withScripts.length ? withScripts : undefined, declined: declined.length ? declined : undefined, change, date: today(), commit: head ?? 'none', code, type, tests, items: all, overrides, reviews, securityNeed: security, scenarioCheck: check, webUi: isWebUi, ...(Object.keys(scenarios).length ? { scenarios } : {}), safeguards: safeguards ?? undefined, ...(ok ? { ok } : {}), ...(earlier ? { earlier } : {}), ...(prev?.browser ? { browser: prev.browser } : {}), ...(prev?.docsSync ? { docsSync: prev.docsSync } : {}), ...(prev?.resolved?.length ? { resolved: prev.resolved } : {}) });
}

export function setReview({ dir, change, source, how, note }) {
  if (!REVIEW_SOURCES.includes(source)) throw new Error(`--source must be one of ${REVIEW_SOURCES.join(', ')}`);
  if (!REVIEW_HOW.includes(how)) throw new Error('--how must be ran, substitute or skipped');
  if (how !== 'ran' && (!note || !String(note).trim())) throw new Error('--note is required for substitute or skipped: say why');
  const file = reportPath(dir, change);
  const state = readState(file);
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  state.reviews = { ...(state.reviews ?? {}), [source]: { how, note: note ? String(note).trim() : '', date: today() } };
  return save(file, state);
}

/** Records an on-request browser check (design-trial D5). Issues are ADVISORY (B1…); a re-run replaces the last one. */
export function setBrowser({ dir, change, result: res, issues = [], shots = [] }) {
  if (!['pass', 'issues'].includes(res)) throw new Error('--result must be pass or issues');
  const list = (Array.isArray(issues) ? issues : [issues]).map(s => String(s).trim()).filter(Boolean);
  if (res === 'issues' && !list.length) throw new Error('--result issues needs at least one --issue "..."');
  const file = reportPath(dir, change);
  const state = readState(file);
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  state.items = state.items.filter(i => i.source !== 'browser' && i.source !== 'browser-hint');
  list.forEach((text, n) => state.items.push({ id: `B${n + 1}`, level: 'ADVISORY', what: 'browser check', detail: text, source: 'browser' }));
  state.browser = { result: res, date: today(), commit: git(dir, ['rev-parse', '--short', 'HEAD']) ?? null, shots: (Array.isArray(shots) ? shots : String(shots ?? '').split(',')).map(s => String(s).trim()).filter(Boolean) };
  return save(file, state);
}

export const FINDING_SOURCES = { security: 'S', code: 'C', spec: 'V', probe: 'X', ui: 'I' };

export function addFinding({ dir, change, source, severity, text }) {
  if (!FINDING_SOURCES[source]) throw new Error(`--source must be one of ${Object.keys(FINDING_SOURCES).join(', ')}`);
  // A code finding with no severity is medium: it's advice either way, and a refusal meant recording it twice (D6).
  // Security still needs one, since it decides what blocks.
  if (source === 'code' && severity == null) severity = 'medium';
  if ((source === 'security' || source === 'code' || severity != null) && !SEVERITIES.includes(severity)) throw new Error('--severity must be high, medium or low');
  if (!text || !String(text).trim()) throw new Error('--text is required');
  const file = reportPath(dir, change);
  const state = readState(file);
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  // Ids are never reused, even after a resolve (code review C1): next number after the highest ever used.
  const prefix = FINDING_SOURCES[source];
  const used = [...state.items.map(i => i.id), ...(state.resolved ?? []).map(r => r.item), ...(state.kept ?? []).map(k => k.item)]
    .filter(x => x.length > 1 && x[0] === prefix && /^\d+$/.test(x.slice(1))).map(x => Number(x.slice(1)));
  const id = `${prefix}${Math.max(0, ...used) + 1}`;
  // High security findings block; medium ones too on a high-risk change (quality-gates "Hard failures and overrides").
  const hard = source === 'security' && (severity === 'high' || (severity === 'medium' && weighted(safeguardsOf(dir, change))));
  const what = source === 'spec' ? 'review against the spec' : source === 'probe' ? 'edge-case probe' : source === 'ui' ? 'UI review (Impeccable)' : `${source} review (${severity})`;
  state.items.push({ id, level: hard ? 'HARD' : 'ADVISORY', what: severity && (source === 'spec' || source === 'probe' || source === 'ui') ? `${what} (${severity})` : what, detail: String(text).trim(), source, ...(severity ? { severity } : {}) });
  return save(file, state);
}

export function addOverride({ dir, change, item, reason }) {
  if (!reason || !String(reason).trim()) throw new Error('--reason is required: an override records why');
  const file = reportPath(dir, change);
  const state = readState(file);
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  const it = state.items.find(i => i.id === item);
  if (!it) throw new Error(`no item "${item}" in the report`);
  if (it.level !== 'HARD') throw new Error(`"${item}" is advisory; only HARD items need an override`);
  if (item === RUNNING_ITEM.id) throw new Error('the tests have not finished, and that cannot be overridden: run verify again');
  state.overrides = state.overrides.filter(o => o.item !== item);
  state.overrides.push({ item, reason: String(reason).trim(), date: today() });
  return save(file, state);
}

/** A fixed advisory finding leaves the open list for "Resolved", with a note (kit-followups D2; spec: quality-gates). */
export function resolveFinding({ dir, change, item, note }) {
  if (!note || !String(note).trim()) throw new Error('--note is required: say how it was fixed (e.g. the commit)');
  const file = reportPath(dir, change);
  const state = readState(file);
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  const it = state.items.find(i => i.id === item);
  if (!it) throw new Error(`no item "${item}" in the report`);
  // Generated items come back on every run; only review findings can be resolved (code review C2). A fixed HARD
  // review finding is resolved the same way, then the re-run passes (quality-gates "Hard failures"; L19).
  if (!RESOLVABLE.includes(it.source)) throw new Error(`"${item}" is generated by every run; only review findings can be resolved`);
  state.items = state.items.filter(i => i.id !== item);
  state.resolved = [...(state.resolved ?? []).filter(r => r.item !== item), { item, what: it.what, detail: it.detail ?? '', note: String(note).trim(), date: today() }];
  return save(file, state);
}

/** The review findings still open: neither resolved nor kept (faster-verify D5; spec: quality-gates "Fix all checked before a re-run"). */
export function openFindings({ dir, change }) {
  const state = readState(reportPath(dir, change));
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  return state.items.filter(i => RESOLVABLE.includes(i.source) && !state.overrides.some(o => o.item === i.id)).map(i => ({ id: i.id, level: i.level, what: i.what, detail: i.detail ?? '' }));
}

/** An advisory finding the user decided to leave as it is: it leaves the open list for "Kept", with their reason (D5). */
export function keepFinding({ dir, change, item, reason }) {
  if (!reason || !String(reason).trim()) throw new Error("--reason is required: say why it stays (the user's words)");
  const file = reportPath(dir, change);
  const state = readState(file);
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  const it = state.items.find(i => i.id === item);
  if (!it) throw new Error(`no item "${item}" in the report`);
  if (!RESOLVABLE.includes(it.source)) throw new Error(`"${item}" is generated by every run; only review findings can be kept`);
  if (it.level === 'HARD') throw new Error(`"${item}" blocks the archive: it can't be kept, only fixed or overridden with the user's reason`);
  state.items = state.items.filter(i => i.id !== item);
  state.kept = [...(state.kept ?? []).filter(k => k.item !== item), { item, what: it.what, detail: it.detail ?? '', ...(it.severity ? { severity: it.severity } : {}), reason: String(reason).trim(), date: today() }];
  return save(file, state);
}

/** Records how one scenario is checked: a test file, or by hand with a note (quality-gates "Scenario-to-test check"). */
export function setScenario({ dir, change, name, test: testFile, byHand = false, note }) {
  const file = reportPath(dir, change);
  const state = readState(file);
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  const known = deltaScenarios(dir, change).map(x => x.name);
  if (!known.includes(name)) throw new Error(`no scenario "${name}" in the change's specs (use "<capability>: <scenario>")`);
  if (byHand ? !String(note ?? '').trim() : !testFile) throw new Error(byHand ? '--note is required with --by-hand: say how it was checked' : 'pass --test <path> or --by-hand --note "..."');
  if (!byHand && !fs.existsSync(path.join(dir, testFile))) throw new Error(`test file not found: ${testFile}`);
  state.scenarios = { ...(state.scenarios ?? {}), [name]: byHand ? { byHand: true, note: String(note).trim(), date: today() } : { test: posix(testFile), date: today() } };
  state.scenarioCheck = scenarioCheck(dir, change, state.scenarios);
  state.items = state.items.filter(i => i.id !== `N:${name}`);
  return save(file, state);
}

/** Records the user's OK before merge on a high-risk change. Never a gate (quality-gates "User's OK before merge"). */
const OK_ITEM = { id: 'K:ok', level: 'ADVISORY', what: 'your OK before merge (high-risk change): not given yet', source: 'ok' };
export function setOk({ dir, change, note }) {
  const file = reportPath(dir, change);
  const state = readState(file);
  if (!state) throw new Error('no report yet: run "verify.mjs run" first');
  dropAgreement(dir, change); // an OK alone: close asks its own question, also when an earlier OK named the steps
  state.ok = { date: today(), ...(note ? { note: String(note).trim() } : {}) };
  state.items = state.items.filter(i => i.id !== 'K:ok');
  return save(file, state);
}

/** The user took the OK back: the report asks for it again. Returns whether it had one. */
export function clearOk({ dir, change }) {
  if (!fs.existsSync(path.join(dir, 'openspec', 'changes', change, 'verify.md'))) return false; // archived: its report is history
  const file = reportPath(dir, change), state = readState(file);
  if (!state?.ok) return false;
  delete state.ok;
  if (wantsOk(safeguardsOf(dir, change)) && !state.items.some(i => i.id === 'K:ok')) state.items.push({ ...OK_ITEM });
  save(file, state);
  return true;
}

/**
 * A fingerprint of the project's code as it is now: a git tree id of every tracked and new (not ignored) file
 * in the project folder, without the plan, the notes and the tools' settings (NOT_CODE). The same code gives the same id, committed or not,
 * and whatever the history. Built in a scratch index inside .git, so the real index and the files are untouched.
 * null without git. Review of the 2.2.1 gate, 2026-12-18: comparing commits blocked verified-but-uncommitted code.
 */
// Written by the kit, the agent and verify's own later steps (reports, settings, the plan, design context): never the
// project's code. Found by the smoke test (.claude/kit.json) and a review (Impeccable's files, a custom knowledge folder).
const NOT_CODE = ['openspec', 'knowledge', '.claude', '.gitignore', '.impeccable', 'PRODUCT.md', 'DESIGN.md'];

/** The project's own paths that aren't code (.claude/kit.json verify.not_code, verify-not-code-setting D2): folders, files
 *  or glob patterns. An entry that could reach outside the project or act as a git option or pathspec magic is ignored. */
export function notCodeSetting(dir) {
  let list = [];
  try { list = JSON.parse(fs.readFileSync(path.join(dir, '.claude', 'kit.json'), 'utf8').replace(/^\uFEFF/, ''))?.verify?.not_code ?? []; } catch { /* no or unreadable kit.json */ }
  if (!Array.isArray(list)) return { paths: [], ignored: [{ entry: String(list), why: 'not_code must be a list' }] };
  const paths = [], ignored = [];
  for (const e of list) {
    const parts = typeof e === 'string' ? e.replace(/\\/g, '/').split('/').filter(x => x !== '') : [];
    const why = typeof e !== 'string' ? 'not text' : !e.trim() ? 'empty' : /^[-:]/.test(e) ? 'starts with - or :' : path.isAbsolute(e) || /^[a-z]:/i.test(e) ? 'not a relative path'
      : parts.includes('..') ? 'reaches outside the project'
      : parts.every(x => x === '.' || /^\*+$/.test(x)) ? 'would leave out the whole project' : null;
    if (why) ignored.push({ entry: String(e), why }); else paths.push(parts.filter(x => x !== '.').join('/'));
  }
  return { paths, ignored };
}

function notCode(dir) {
  const k = path.relative(dir, knowledgeDir(dir)).split(path.sep).join('/');
  return [...new Set([...NOT_CODE, ...(k && !k.startsWith('..') ? [k] : [])])];
}

//
// `rev`: the code as committed there, not the files on disk. `skip`: paths to leave out in place of the ones above.
export function codeTree(dir, { rev = null, skip: only = null } = {}) {
  const g = locate('git')?.path ?? 'git';
  const real = gitq(dir, ['rev-parse', '--git-path', 'index']);
  const where = gitq(dir, ['rev-parse', '--git-path', `kit-code-index-${process.pid}-${Date.now()}`]); // one per run: runs at once never share it
  const prefix = gitq(dir, ['rev-parse', '--show-prefix']);
  if (!real || !where || prefix == null) return null;
  const file = path.resolve(dir, where);
  const skip = only ?? notCode(dir);
  const run = args => { const r = spawnSync(g, ['-c', 'core.quotePath=false', ...args], { cwd: dir, encoding: 'utf8', timeout: 60000, env: { ...process.env, GIT_INDEX_FILE: file } }); return r.status === 0 ? r.stdout.trim() : null; };
  try {
    // A copy of the real index: its file times let git skip files that haven't changed. Without one, every file is hashed.
    if (rev) { if (/^-/.test(rev) || run(['read-tree', rev]) == null) return null; }
    else try { fs.copyFileSync(path.resolve(dir, real), file); } catch { /* no commits or no index yet */ }
    // Each entry as a literal path (a real name like app/[slug]) and as a glob, which matches a folder but not what is in it.
    const own = (only ? [] : notCodeSetting(dir).paths).flatMap(p => [`literal)${p}`, `glob)${p}`, `glob)${p}/**`]);
    if (run(['rm', '-r', '-q', '-f', '--cached', '--ignore-unmatch', '--', ...skip, ...own.map(p => `:(${p}`)]) == null) return null;
    if (!rev && run(['add', '-A', '--', '.', ...skip.map(p => `:(exclude)${p}`), ...own.map(p => `:(exclude,${p}`)]) == null) return null;
    return run(['write-tree', ...(prefix ? [`--prefix=${prefix}`] : [])]);
  } finally { fs.rmSync(file, { force: true }); fs.rmSync(`${file}.lock`, { force: true }); }
}

const HEX = /^[0-9a-f]{40}([0-9a-f]{24})?$/;

/** Files whose code changed since the verify run ([] when none), or null when the report has no fingerprint (older reports) or git can't tell. */
export function changedAfterVerify(dir, tree) {
  // Only an object id: the report is a file in the repo, so a value like --output=x must never reach git as an option.
  if (!HEX.test(String(tree ?? ''))) return null;
  const now = codeTree(dir);
  if (!now) return null;
  if (now === tree) return [];
  const out = gitq(dir, ['diff', '--name-only', tree, now, '--']);
  const names = (out ?? '').split('\n').map(x => x.trim()).filter(Boolean);
  return names.length ? names : ['(the file list is no longer available)'];
}

export function verifyStatus({ dir, change, checkCode = false }) {
  const file = path.join(dir, 'openspec', 'changes', change, 'verify.md');
  const state = readState(file);
  if (!state) return { change, status: 'missing' };
  return { change, status: result(state), reviews: state.reviews ?? {}, hard: state.items.filter(i => i.level === 'HARD' && !state.overrides.some(o => o.item === i.id)).map(i => i.what), okPending: state.items.some(i => i.id === 'K:ok'), ...(checkCode ? { commit: state.commit, changedAfter: changedAfterVerify(dir, state.code) } : {}) };
}

export function installPrepush({ dir, registry = loadRegistry() }) {
  const hooksDir = git(dir, ['rev-parse', '--git-path', 'hooks']);
  if (!hooksDir) throw new Error('not a git repository');
  const file = path.resolve(dir, hooksDir, 'pre-push');
  if (fs.existsSync(file)) return { installed: false, path: posix(file), reason: 'a pre-push hook already exists; left untouched' };
  const policy = policyFor(registry, projectType(dir));
  const scripts = scriptsOf(dir);
  // An offered command (the build) runs only on a yes, so never on every push (verify X4).
  const named = x => [x.script, ...(x.also ?? [])].find(n => Object.hasOwn(scripts, n));
  const cands = (policy.tests ?? []).filter(x => (x.when ?? 'always') !== 'offered' && named(x));
  const pick = cands.find(x => x.required) ?? cands[0];
  if (!pick) throw new Error('no test script from the policy exists in package.json');
  const t = { script: named(pick) };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `#!/bin/sh\n# Installed by /kit:verify (opt-in): run the tests before every push.\nnpm run ${t.script} || { echo "pre-push: npm run ${t.script} failed; push stopped" >&2; exit 1; }\n`, { mode: 0o755 });
  return { installed: true, path: posix(file), script: t.script };
}

// ---------- CLI ----------

function parseArgs(argv) {
  const o = { cmd: argv[0], dir: process.cwd(), json: false };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json' || a === '--install' || a === '--fresh' || a === '--wait') o[a.slice(2)] = true;
    else if (a === '--skip') (o.skipScripts ??= []).push(...String(argv[++i] ?? '').split(',').map(x => x.trim()).filter(Boolean));
    else if (a === '--with') (o.withScripts ??= []).push(...String(argv[++i] ?? '').split(',').map(x => x.trim()).filter(Boolean));
    else if (a === '--by-hand') o.byHand = true;
    else if (a === '--issue') (o.issues ??= []).push(argv[++i]);
    else if (a.startsWith('--')) o[a.slice(2)] = argv[++i];
    else throw new Error(`unexpected argument ${a}`);
  }
  o.dir = path.resolve(o.dir);
  return o;
}

function docsScanText(s) {
  const L = [`docs-scan ${s.change}`,
    `  docs last updated: ${s.docsUpdated ? `${s.docsUpdated.date} (${s.docsUpdated.commit})` : 'never committed'}; code commits since: ${s.codeCommitsSince ?? 'unknown'}`,
    `  apply receipt:     ${s.receipt ? `${s.receipt.length} items` : 'none'}`,
    ...(s.receipt ?? []).map((x, i) => `    ${i + 1}. ${x}`),
    `  dependencies:      ${s.deps ? `added ${s.deps.added.map(d => `${d.name}${d.planned ? '' : ' (unplanned)'}`).join(', ') || 'none'}; removed ${s.deps.removed.join(', ') || 'none'}` : 'not checked (no package.json, or no base commit to compare with)'}`];
  return L.join('\n');
}

function summary(s) {
  const r = result(s);
  const hard = s.items.filter(i => i.level === 'HARD');
  const L = [`verify ${s.change}: ${r.toUpperCase()}  (report: openspec/changes/${s.change}/verify.md)`];
  for (const o of s.offers ?? []) L.push(`  offer    ${o.script}: ${o.why} (ask the user once; yes: run again with --with ${o.script}, no: --skip ${o.script})`);
  for (const t of s.tests) L.push(`  test     ${t.script.padEnd(18)} ${t.result}${rowNote(t)}`);
  for (const i of hard) L.push(`  HARD     ${i.id}: ${i.what}${s.overrides.some(o => o.item === i.id) ? ' (overridden)' : ''}`);
  for (const i of [...reviewItems(s), ...s.items.filter(x => x.level === 'ADVISORY')]) L.push(`  advisory ${i.id}: ${i.what}${i.detail && i.source !== 'tests' ? ` - ${i.detail}` : ''}`);
  for (const r of s.resolved ?? []) L.push(`  resolved ${r.item}: ${r.note}`);
  for (const k of s.kept ?? []) L.push(`  kept     ${k.item}: ${k.reason}`);
  if (s.scenarioCheck) { const m = s.scenarioCheck.filter(x => x.status === 'maybe').length; L.push(`  scenarios ${s.scenarioCheck.length}: ${s.scenarioCheck.filter(x => x.status === 'missing').length} without a test${m ? `, ${m} maybe` : ''}`); }
  if (s.securityNeed?.needed && !['ran', 'substitute'].includes(s.reviews?.security?.how)) L.push(`  security review needed: ${s.securityNeed.why}`);
  for (const src of REVIEW_SOURCES) if (s.reviews?.[src]) L.push(`  review   ${src}: ${s.reviews[src].how}${s.reviews[src].note ? ` (${s.reviews[src].note})` : ''}`);
  return L.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const o = parseArgs(process.argv.slice(2));
    let out, code = 0;
    if (o.cmd === 'others') { const l = testRuns(o.dir); out = o.json ? l : l.length ? l.map(r => `another verify run is going: ${runText(r)}`).join('\n') : 'no other verify run is going'; }
    else if (o.cmd === 'run') { o.onWait = l => console.error(`waiting for ${l.map(runText).join(' and ')}`); if (!o.wait) for (const r of testRuns(o.dir)) console.error(`another verify run is going: ${runText(r)}. Both may be slower, and tests sensitive to timing can fail`); const s = runVerify(o); const bad = notCodeSetting(o.dir).ignored; out = o.json ? { ...s, ignoredNotCode: bad } : [...bad.map(b => `verify.not_code: ignored "${b.entry}" (${b.why})`), summary(s)].join('\n'); code = result(s) === 'fail' ? 1 : 0; }
    else if (o.cmd === 'finding') { const s = addFinding(o); const defaulted = o.source === 'code' && o.severity == null; out = o.json ? { ...s, ...(defaulted ? { severityDefaulted: 'medium' } : {}) } : `${o.source === 'code' && o.severity == null ? 'severity not given: recorded as medium\n' : ''}${summary(s)}`; }
    else if (o.cmd === 'browser') { const s = setBrowser({ ...o, result: o.result, shots: o.shots ?? [] }); out = o.json ? s : summary(s); }
    else if (o.cmd === 'reviewed') { const s = setReview(o); out = o.json ? s : summary(s); }
    else if (o.cmd === 'override') { const s = addOverride(o); out = o.json ? s : summary(s); }
    else if (o.cmd === 'open') { const list = openFindings(o); out = o.json ? list : list.length ? [`${list.length} finding(s) still open: fix and resolve each one, or keep it with the user's reason`, ...list.map(x => `  ${x.id.padEnd(5)} ${x.level.padEnd(8)} ${x.what}${x.detail ? ` - ${x.detail}` : ''}`)].join('\n') : 'no findings open'; }
    else if (o.cmd === 'keep') { const s = keepFinding(o); out = o.json ? s : summary(s); }
    else if (o.cmd === 'resolve') { const s = resolveFinding(o); out = o.json ? s : summary(s); }
    else if (o.cmd === 'docs-scan') { const s = docsScan(o); out = o.json ? s : docsScanText(s); }
    else if (o.cmd === 'docs-sync') { const s = setDocsSync({ ...o, leftOut: o['left-out'] }); out = o.json ? s : summary(s); }
    else if (o.cmd === 'scenarios') { const list = scenarioCheck(o.dir, o.change, readState(reportPath(o.dir, o.change))?.scenarios ?? {}); out = o.json ? list : list.length ? list.map(x => `  ${x.status.padEnd(8)} ${x.name}${x.test ? `  (${x.test})` : ''}`).join('\n') : "no scenarios in the change's specs"; }
    else if (o.cmd === 'scenario') { const s = setScenario(o); out = o.json ? s : summary(s); }
    else if (o.cmd === 'ok') { const s = setOk(o); out = o.json ? s : summary(s); }
    else if (o.cmd === 'status') { const s = verifyStatus(o); out = o.json ? s : `${s.change}: ${s.status}${s.hard?.length ? `\n  ${s.hard.join('\n  ')}` : ''}`; }
    else if (o.cmd === 'prepush' && o.install) { const r = installPrepush(o); out = o.json ? r : r.installed ? `installed ${r.path} (runs npm run ${r.script})` : `not installed: ${r.reason} (${r.path})`; }
    else throw new Error('commands: run, others, finding, reviewed, scenarios, scenario, ok, browser, override, resolve, open, keep, docs-scan, docs-sync, status, prepush --install');
    console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 2));
    process.exitCode = code;
  } catch (e) {
    console.error(`error: ${e.message}`);
    process.exitCode = 2;
  }
}
