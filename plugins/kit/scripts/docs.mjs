// /kit:docs: scan the project's living-docs sources and build the docs page (kit-docs design D1-D4, D9;
// spec: living-docs). Mechanical only; the skill drafts the curated notes. Zero dependencies.
// Usage: node docs.mjs <scan [--spec <prefix>]|build> --dir <project> [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { readDecisions } from './decisions.mjs';
import { prdLink, knowledgeRel, parseFrontmatter } from './knowledge.mjs';
import { renderPage, PAGE_MARK } from './docs-page.mjs';
import { parseReport } from './report-format.mjs';
import { deltaRequirements } from './verify.mjs';
import { localDate } from './local-date.mjs';
import { locate } from './locate.mjs';

// Git through locate, like the other scripts: on Windows git may not be on the agent's PATH (health review).
let gitPath;
const gitBin = () => (gitPath ??= locate('git')?.path ?? 'git');

export { PAGE_MARK };

const posix = p => p.split(path.sep).join('/');
const lines = text => String(text ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');
const KW = /^\s*-\s+\*\*(GIVEN|WHEN|THEN|AND)\*\*\s*(.*)$/;

/** One spec.md: purpose, requirements (names kept; `openspec show --json` drops them) and scenario rows. */
export function parseSpec(text) {
  const out = { purpose: '', requirements: [], warnings: [] };
  let section = null, req = null, sc = null;
  const body = [];
  // Text before the first scenario; a later flush (no body collected) must not overwrite it.
  const flushReq = () => { const t = body.splice(0).join('\n').trim(); if (req && t) req.text = t; };
  for (const line of lines(text)) {
    let m;
    if ((m = /^##\s+(.*)$/.exec(line)) && !line.startsWith('###')) {
      flushReq(); req = null; sc = null; section = m[1].trim(); continue;
    }
    if ((m = /^###\s+Requirement:\s*(.*)$/.exec(line))) {
      flushReq(); sc = null;
      const name = m[1].trim();
      if (!name) { out.warnings.push('a requirement heading has no name'); req = null; continue; }
      req = { name, text: '', scenarios: [] };
      out.requirements.push(req);
      continue;
    }
    if ((m = /^####\s+Scenario:\s*(.*)$/.exec(line))) {
      if (!req) { out.warnings.push(`scenario "${m[1].trim()}" is outside a requirement`); sc = null; continue; }
      if (!sc) flushReq();
      sc = { name: m[1].trim(), rows: [] };
      req.scenarios.push(sc);
      continue;
    }
    if (sc) {
      if ((m = KW.exec(line))) sc.rows.push({ kw: m[1], text: m[2].trim() });
      else if (line.trim() && sc.rows.length) sc.rows[sc.rows.length - 1].text += ` ${line.trim()}`;
      continue;
    }
    if (req) body.push(line);
    else if (section === 'Purpose' && line.trim()) out.purpose += (out.purpose ? '\n' : '') + line.trim();
  }
  flushReq();
  for (const r of out.requirements) for (const s of r.scenarios) {
    if (!s.rows.length) out.warnings.push(`scenario "${s.name}" in "${r.name}" has no GIVEN/WHEN/THEN lines`);
  }
  return out;
}

/** Every openspec/specs/<path>/spec.md, sorted by path (POSIX). */
export function findSpecs(dir, root = path.join(dir, 'openspec', 'specs')) {
  const found = [];
  const walk = d => {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'spec.md' && d !== root) found.push({ path: posix(path.relative(root, d)), file: p });
    }
  };
  walk(root);
  return found.sort((a, b) => cmp(a.path, b.path));
}

/** `moving-around` -> `Moving around`. */
const ACRONYMS = new Set(['prd', 'ui', 'ux', 'api', 'sso', 'url', 'pdf', 'ai', 'id', 'seo', 'cli', 'mcp']);
export const segmentName = seg => {
  const s = seg.replace(/[-_]+/g, ' ').trim().split(' ').map(w => (ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w)).join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Tree of products and sub-features from the spec folder paths. */
export function specTree(specs) {
  const roots = [];
  const nodes = new Map();
  const nodeFor = p => {
    if (nodes.has(p)) return nodes.get(p);
    const segs = p.split('/');
    const node = { name: segmentName(segs.at(-1)), path: p, hasSpec: false, children: [] };
    nodes.set(p, node);
    (segs.length > 1 ? nodeFor(segs.slice(0, -1).join('/')).children : roots).push(node);
    return node;
  };
  for (const s of specs) nodeFor(s.path).hasSpec = true;
  const sort = list => { list.sort((a, b) => cmp(a.path, b.path)); list.forEach(n => sort(n.children)); return list; };
  return sort(roots);
}

// Windows editors may save a UTF-8 BOM; it would hide frontmatter and the first heading.
const read = f => { try { return fs.readFileSync(f, 'utf8').replace(/^﻿/, ''); } catch { return null; } };
const list = d => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
const byRel = (a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0);

/** Section bodies of a Markdown file by `## ` heading. */
function sections(text) {
  const out = {};
  let cur = null;
  for (const line of lines(text)) {
    const m = /^##\s+(.*)$/.exec(line);
    if (m && !line.startsWith('###')) { cur = m[1].trim(); out[cur] = []; continue; }
    if (cur) out[cur].push(line);
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join('\n').trim()]));
}

const DATED = /^(\d{4}-\d{2}-\d{2})-(.+)$/;
const cmp = (a, b) => a.localeCompare(b, 'en'); // fixed locale: the same order on every machine (kit-followups D8)

/** When each archive folder was first committed: Map(folder -> seconds). One git call for all of them, since next and
 *  status ask on every run (a call per folder took over 10 s with 59 archived changes). */
function archivedTimes(dir) {
  const r = spawnSync(gitBin(), ['-c', 'core.quotePath=false', 'log', '--diff-filter=A', '--no-renames', '--relative', '--name-only', '--format=%x01%ct', '--', 'openspec/changes/archive'], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 28 });
  const at = new Map();
  let t = 0;
  for (const l of r.status === 0 ? r.stdout.split(/\r?\n/) : []) {
    if (l.startsWith('\x01')) t = Number(l.slice(1));
    else if (l) { const n = l.split('/')[3]; at.set(n, Math.min(t, at.get(n) ?? Infinity)); }
  }
  return at;
}

/** Archive folder names, newest first: dated ones by date, same-day ones by when they were archived (then name), undated ones after, by name. */
function archiveFolders(dir) {
  const names = list(path.join(dir, 'openspec', 'changes', 'archive')).filter(e => e.isDirectory()).map(e => e.name);
  const day = n => DATED.exec(n)?.[1] ?? null;
  const counts = {};
  for (const n of names) if (day(n)) counts[day(n)] = (counts[day(n)] ?? 0) + 1;
  // git only for ties. Not committed yet (just archived): the newest.
  const times = Object.values(counts).some(c => c > 1) ? archivedTimes(dir) : new Map();
  const at = Object.fromEntries(names.map(n => [n, times.get(n) ?? Infinity]));
  return names.sort((a, b) => {
    const da = day(a), db = day(b);
    if (da && db) return da !== db ? (da < db ? 1 : -1) : (at[b] - at[a]) || cmp(b, a);
    return da ? -1 : db ? 1 : cmp(a, b);
  });
}

const PICTURE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(jpe?g|png|webp)$/i;

/** A change's kept pictures as links relative to the docs page (docs-page-pictures D2: linked, never embedded). */
function pictureLinks(a, dir) {
  if (!a.pictures?.length) return null;
  const from = docsPage(dir).slice(0, -1).join('/');
  return { folder: a.folder, change: a.change, date: a.date, files: a.pictures.map(f => ({ name: f, src: path.posix.relative(from, `openspec/changes/archive/${a.folder}/pictures/${f}`).split('/').map(encodeURIComponent).join('/') })) };
}

/** Archived changes, newest first (dated folders by date, then undated by name). History is read, never stored (D9).
 *  `requirements` maps each touched spec path to the requirement names its delta names. */
export function archivedChanges(dir) {
  const root = path.join(dir, 'openspec', 'changes', 'archive');
  return archiveFolders(dir).map(name => ({ name })).map(e => {
    const m = DATED.exec(e.name);
    const why = (sections(read(path.join(root, e.name, 'proposal.md')) ?? '').Why ?? '').split('\n').find(l => l.trim()) ?? '';
    const specs = findSpecs(dir, path.join(root, e.name, 'specs'));
    const requirements = Object.fromEntries(specs.map(sp => [sp.path, parseSpec(read(sp.file)).requirements.map(r => r.name)]));
    // Pictures kept at close (visual-check D6). Only picture files count (docs-page-pictures D5).
    const pictures = list(path.join(root, e.name, 'pictures')).filter(f => f.isFile() && PICTURE.test(f.name)).map(f => f.name).sort();
    return { folder: e.name, date: m ? m[1] : null, change: m ? m[2] : e.name, why: why.trim(), specPaths: specs.map(sp => sp.path), requirements, pictures };
  });
}

/** The newest archived change whose delta for `specPath` names the requirement, or null. */
export function lastChangedBy(archives, specPath, reqName) {
  return archives.find(a => (a.requirements?.[specPath] ?? []).includes(reqName)) ?? null;
}

/** Capability note: optional "How it works, roughly" and "Why" entries (`- **<requirement>**: text`, `[[card]]` links), and the
 *  first-time-reader intro (change-reports D8): a `title:` front field, "In short", "You use it when", "Key points". */
export function parseNote(text) {
  const { fm, body } = frontmatter(text ?? '');
  const s = sections(body);
  const why = [];
  for (const line of lines(s.Why ?? '')) {
    const m = /^\s*-\s+\*\*(.+?)\*\*:?\s*(.*)$/.exec(line);
    if (m) why.push({ requirement: m[1].trim(), text: m[2].trim(), cards: [] });
    else if (line.trim() && why.length) why.at(-1).text += ` ${line.trim()}`;
  }
  for (const e of why) e.cards = [...e.text.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1].trim());
  const intro = { title: fm.title || null, short: s['In short'] || null, when: s['You use it when'] || null, points: s['Key points'] || null };
  return { how: s['How it works, roughly'] || null, why, intro: Object.values(intro).some(Boolean) ? intro : null };
}

/**
 * `reports` in `.claude/kit.json`: 'commit', 'local', or null when not asked yet (kit-close D7). A worktree whose stamp
 * lacks it reads the main checkout's (design D6), so a local answer given there is never missed here.
 */
export function reportsSetting(dir) {
  const at = d => { try { const v = JSON.parse(fs.readFileSync(path.join(d, '.claude', 'kit.json'), 'utf8')).reports; return v === 'commit' || v === 'local' ? v : null; } catch { return null; } };
  const here = at(dir);
  if (here) return here;
  const r = spawnSync(gitBin(), ['worktree', 'list', '--porcelain'], { cwd: dir, encoding: 'utf8' });
  const main = r.status === 0 ? /^worktree (.+)$/m.exec(r.stdout)?.[1] : null;
  return main && path.resolve(main) !== path.resolve(dir) ? at(main) : null;
}

/** Every kept report.md of active and archived changes, newest first (spec: living-docs "Reports tab"). */
export function findReports(dir) {
  const root = path.join(dir, 'openspec', 'changes');
  const found = [
    ...list(root).filter(e => e.isDirectory() && e.name !== 'archive').map(e => ({ folder: e.name, rel: e.name, archived: false })),
    ...list(path.join(root, 'archive')).filter(e => e.isDirectory()).map(e => ({ folder: e.name, rel: `archive/${e.name}`, archived: true })),
  ];
  const out = [];
  for (const f of found) {
    const text = read(path.join(root, ...f.rel.split('/'), 'report.md'));
    if (text == null) continue;
    const r = parseReport(text);
    const m = DATED.exec(f.folder);
    const change = f.archived && m ? m[2] : f.folder;
    const specsRoot = path.join(root, ...f.rel.split('/'), 'specs');
    const delta = fs.existsSync(specsRoot) ? deltaRequirements(specsRoot) : null;
    out.push({
      ...r, change, folder: f.folder, archived: f.archived, date: r.date || (m ? m[1] : ''), file: `openspec/changes/${f.rel}/report.md`,
      capabilities: delta?.capabilities ?? [],
      counts: delta?.capabilities.length ? { Added: delta.added, Changed: delta.modified, Removed: delta.removed, Renamed: delta.renamed } : {},
    });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : cmp(a.change, b.change)));
}

/** Tools inventory: `## group`, `### tool`, bullets packages / for / used by / added by / dev. */
export function parseTools(text) {
  const groups = [];
  let tool = null;
  for (const line of lines(text)) {
    let m;
    if ((m = /^##\s+(.*)$/.exec(line)) && !line.startsWith('###')) { groups.push({ group: m[1].trim(), tools: [] }); tool = null; continue; }
    if ((m = /^###\s+(.*)$/.exec(line))) {
      if (!groups.length) groups.push({ group: 'Other', tools: [] });
      tool = { name: m[1].trim(), packages: [], purpose: '', usedBy: '', addedBy: '', dev: false };
      groups.at(-1).tools.push(tool);
      continue;
    }
    if (tool && (m = /^\s*-\s+(packages|for|used by|added by|dev):\s*(.*)$/i.exec(line))) {
      const [k, v] = [m[1].toLowerCase(), m[2].trim()];
      if (k === 'packages') tool.packages = v.split(',').map(x => x.trim()).filter(Boolean);
      else if (k === 'for') tool.purpose = v;
      else if (k === 'used by') tool.usedBy = v;
      else if (k === 'added by') tool.addedBy = v;
      else tool.dev = /^(yes|true)$/i.test(v);
    }
  }
  // No packages line: match by the tool's name, and never report it as gone.
  for (const g of groups) for (const t of g.tools) if (!t.packages.length) { t.packages = [t.name]; t.inferred = true; }
  return groups;
}

/** Foundation card: frontmatter (title, status, replaced_by) and `## ` sections. `rel` is relative to knowledge/foundations. */
export function parseCard(text, rel) {
  const { fm, body } = frontmatter(text);
  const segs = posix(rel).replace(/\.md$/, '').split('/');
  const slug = segs.at(-1);
  return {
    slug, product: segs.length > 1 ? segs[0] : null, title: fm.title || slug,
    status: fm.status === 'replaced' ? 'replaced' : 'current', replacedBy: fm.replaced_by || null,
    sections: sections(body),
  };
}

/** Frontmatter (cards, PRDs, notes) and the body after it, read by the same parser prd-check uses (knowledge.mjs), so the
 *  docs page and the kit never read one PRD two ways (health review). Broken frontmatter keeps what was read before the
 *  error; prd-check reports the error itself. */
function frontmatter(text) {
  const r = parseFrontmatter(lines(text ?? '').join('\n'));
  const fm = {};
  for (const [k, v] of Object.entries(r.data)) fm[k] = Array.isArray(v) ? v : String(v);
  const t = lines(text ?? '').join('\n').replace(/^\uFEFF/, '');
  const m = r.ok ? null : /^---\n[\s\S]*?\n---\n?/.exec(t);
  return { fm, body: r.ok ? r.body : (m ? t.slice(m[0].length) : t) };
}

export const PAGE = ['knowledge', 'docs', 'index.html'];
/** The docs page and the reports-only page, under the project's knowledge folder (spec: knowledge-capture "configurable"). */
export const docsPage = dir => [...knowledgeRel(dir).split('/'), 'docs', 'index.html'];
export const reportsPage = dir => [...knowledgeRel(dir).split('/'), 'reports', 'index.html'];

/** Last commit date of a file (git), else its modified date; null when missing. A file with uncommitted changes
 *  (/kit:docs never commits) uses its modified date, so a just-refreshed note isn't reported stale again. */
function fileDate(dir, file) {
  if (!fs.existsSync(file)) return null;
  const st = spawnSync(gitBin(), ['status', '--porcelain', '--', file], { cwd: dir, encoding: 'utf8' });
  if (st.status === 0 && st.stdout.trim()) return localDate(fs.statSync(file).mtime);
  const r = spawnSync(gitBin(), ['log', '-1', '--format=%cs', '--', file], { cwd: dir, encoding: 'utf8' });
  const d = r.status === 0 ? r.stdout.trim() : '';
  return d || localDate(fs.statSync(file).mtime);
}

/** Every foundation card path (relative to knowledge/foundations, POSIX), sorted. */
export function findCards(dir) {
  const root = path.join(dir, knowledgeRel(dir), 'foundations');
  const out = [];
  const walk = d => { for (const e of list(d)) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.md')) out.push(posix(path.relative(root, p))); } };
  walk(root);
  return out.sort();
}

export function readPackages(dir) {
  const t = read(path.join(dir, 'package.json'));
  if (t == null) return null;
  try { const j = JSON.parse(t); return { name: j.name ?? null, runtime: Object.keys(j.dependencies ?? {}), dev: Object.keys(j.devDependencies ?? {}) }; } catch { return null; }
}

/** What's missing or stale for the living docs (spec: living-docs "Docs scan"). Missing sources are reported, never errors. */
export function scan({ dir, spec }) {
  let specs = findSpecs(dir);
  // One feature only (L32): specs whose path starts with the prefix, e.g. "canvas" for canvas/stickies or canvas-board.
  // The tools inventory is project-wide, so a scoped scan leaves it out.
  const scope = spec === undefined ? null : String(spec).trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (scope !== null) {
    if (!scope) throw new Error('--spec needs a spec path or prefix, e.g. --spec canvas');
    const all = specs;
    specs = all.filter(s => s.path.startsWith(scope));
    if (!specs.length) throw new Error(`no spec path starts with "${scope}". Specs: ${all.map(s => s.path).join(', ') || 'none'}`);
  }
  const archives = archivedChanges(dir);
  const notes = { missing: [], stale: [], noIntro: [] };
  for (const s of specs) {
    const file = path.join(dir, knowledgeRel(dir), 'docs', ...s.path.split('/')) + '.md';
    const date = fileDate(dir, file);
    if (!date) { notes.missing.push(s.path); continue; }
    const intro = parseNote(read(file) ?? '').intro;
    if (!intro?.title || !intro?.short) notes.noIntro.push(s.path);
    const newer = archives.find(a => a.date && a.specPaths.includes(s.path));
    if (newer && newer.date > date) notes.stale.push({ path: s.path, since: newer.folder });
  }
  const pkgs = scope === null ? readPackages(dir) : null;
  let tools = null;
  if (pkgs) {
    const inv = parseTools(read(path.join(dir, knowledgeRel(dir), 'docs', 'tools.md')) ?? '').flatMap(g => g.tools);
    const all = [...pkgs.runtime, ...pkgs.dev];
    const listed = new Set(inv.flatMap(t => t.packages.map(x => x.toLowerCase())));
    tools = { unlisted: all.filter(x => !listed.has(x.toLowerCase())).sort(), gone: inv.filter(t => !t.inferred && !t.packages.some(x => all.includes(x))).map(t => t.name) };
  }
  return {
    specs: specs.map(s => ({ path: s.path, requirements: parseSpec(read(s.file)).requirements.length })),
    notes, tools, cards: findCards(dir).map(c => c.replace(/\.md$/, '')),
    page: pageStatus(dir), scope,
  };
}

const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** Cheap page check for /kit:next: the archive the page was built from vs the newest archive folder. No spec parsing. */
export function pageStatus(dir, page = docsPage(dir)) {
  const html = read(path.join(dir, ...page));
  const m = html ? new RegExp(`<meta name="${PAGE_MARK}" content="([^"]*)"`).exec(html) : null;
  const builtFrom = m && m[1] ? unesc(m[1]) : null;
  const newest = archiveFolders(dir)[0] ?? null;
  return { exists: html != null, builtFrom, stale: html != null && newest != null && builtFrom !== newest };
}


/** Open and later items of every active change's decision record, mapped to a spec path when `from` names one. */
export function undecided(dir, specPaths = findSpecs(dir).map(s => s.path), warnings = []) {
  const root = path.join(dir, 'openspec', 'changes');
  const out = [];
  // Active changes first, then archived ones: a decision put off stays visible after its change is archived (kit-followups D3).
  const active = list(root).filter(e => e.isDirectory() && e.name !== 'archive').map(e => ({ rel: e.name, change: e.name, archived: false }));
  const archived = list(path.join(root, 'archive')).filter(e => e.isDirectory()).map(e => ({ rel: `archive/${e.name}`, change: e.name.replace(/^\d{4}-\d{2}-\d{2}-/, ''), archived: true }));
  for (const c of [...active.sort(byRel), ...archived.sort(byRel)]) {
    const file = path.join(root, c.rel, 'decisions.md');
    if (!fs.existsSync(file)) continue;
    const state = readDecisions(file);
    if (!state) { warnings.push(`openspec/changes/${c.rel}/decisions.md could not be read`); continue; }
    for (const i of state.items ?? []) {
      if (i.status !== 'open' && i.status !== 'later') continue;
      const from = posix(String(i.from ?? ''));
      const specPath = specPaths.filter(sp => from.includes(`specs/${sp}/`)).sort((a, b) => b.length - a.length)[0] ?? null;
      out.push({ change: c.change, id: i.id, text: i.text, date: i.dates?.later ?? i.dates?.opened ?? '', status: i.status, specPath, ...(c.archived ? { archived: true } : {}) });
    }
  }
  return out;
}

/** Title and status of the PRD the newest archived change touching `specPath` names, or null. */
function prdFor(dir, archives, specPath) {
  for (const a of archives) {
    if (!a.specPaths.includes(specPath)) continue;
    const link = prdLink(read(path.join(dir, 'openspec', 'changes', 'archive', a.folder, 'proposal.md')));
    if (!link) continue;
    // A PRD path must stay inside the project; anything else is ignored, not read.
    const file = path.resolve(dir, ...link.path.split('/'));
    const rel = path.relative(path.resolve(dir), file);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) continue;
    const text = read(file);
    // A PRD file that's gone still links by its path; its status is unknown.
    const { fm } = frontmatter(text ?? '');
    return { title: fm.title || link.path, status: fm.status || 'unknown', path: link.path };
  }
  return null;
}

/** Everything the page shows (spec: living-docs "Docs page build", "Open decisions on the page", "Missing sources degrade"). */
export function buildModel({ dir }) {
  const warnings = [];
  const specs = findSpecs(dir);
  const archives = archivedChanges(dir);
  const und = undecided(dir, specs.map(s => s.path), warnings);
  // reports: local keeps report text out of the committed docs page; they go to the local reports page (kit-close D7).
  const reportsLocal = reportsSetting(dir) === 'local';
  const reports = reportsLocal ? [] : findReports(dir);
  const reported = new Set(reports.filter(r => r.archived).map(r => r.folder));
  const pages = {};
  for (const s of specs) {
    const text = read(s.file);
    const spec = parseSpec(text);
    // Missing sources degrade to a warning row, never a silent "No requirements yet." (spec: living-docs).
    if (text == null) spec.warnings.push('spec could not be read');
    else if (!spec.requirements.length && /^##\s+Requirements\s*$/m.test(lines(text).join('\n'))) spec.warnings.push('no requirements could be read from this spec');
    const note = parseNote(read(path.join(dir, knowledgeRel(dir), 'docs', ...s.path.split('/')) + '.md') ?? '');
    const names = new Set(spec.requirements.map(r => r.name));
    const touched = archives.filter(a => a.specPaths.includes(s.path));
    pages[s.path] = {
      title: note.intro?.title || segmentName(s.path.split('/').at(-1)), specName: note.intro?.title ? s.path : null, intro: note.intro,
      crumb: s.path.split('/').map(segmentName), purpose: spec.purpose,
      prd: prdFor(dir, archives, s.path), how: note.how,
      requirements: spec.requirements.map(r => {
        const a = lastChangedBy(archives, s.path, r.name);
        return { ...r, why: note.why.filter(w => w.requirement === r.name).map(({ text, cards }) => ({ text, cards })), change: a ? { folder: a.folder, date: a.date, change: a.change } : null };
      }),
      orphanWhy: note.why.filter(w => !names.has(w.requirement)).map(({ requirement, text }) => ({ requirement, text })),
      // How it looks (docs-page-pictures D1, D3): the newest touching change that kept pictures, the older ones as links.
      pictures: (() => { const all = touched.map(a => pictureLinks(a, dir)).filter(Boolean); return all.length ? { newest: all[0], older: all.slice(1) } : null; })(),
      history: touched.map(({ folder, date, change, why }) => ({ folder, date, change, why, ...(reported.has(folder) ? { report: folder } : {}) })),
      undecided: und.filter(u => u.specPath === s.path).map(({ specPath, ...u }) => u),
      warnings: spec.warnings,
      created: touched.map(a => a.date).filter(Boolean).sort()[0] ?? null,
      updated: touched.map(a => a.date).filter(Boolean).sort().at(-1) ?? null,
    };
  }
  const dated = nodes => nodes.map(n => {
    const children = dated(n.children);
    const own = pages[n.path];
    const all = [own, ...children].filter(Boolean);
    const created = all.map(x => x.created).filter(Boolean).sort()[0] ?? null;
    const updated = all.map(x => x.updated).filter(Boolean).sort().at(-1) ?? null;
    const count = (own?.undecided.length ?? 0) + children.reduce((t, c) => t + c.undecided, 0);
    return { ...n, ...(own?.specName ? { title: own.title } : {}), created, updated, undecided: count, children };
  });
  const tree = dated(specTree(specs));
  for (const pg of Object.values(pages)) { delete pg.created; delete pg.updated; }
  const pkgs = readPackages(dir);
  const pkgName = pkgs?.name ?? null;
  const undecidedByChange = {};
  for (const u of und.filter(u => !u.specPath)) (undecidedByChange[u.change] ??= []).push((({ specPath, ...x }) => x)(u));
  return {
    title: pkgName || path.basename(path.resolve(dir)), builtFrom: archives[0]?.folder ?? null, empty: specs.length === 0, warnings,
    tree, pages,
    cards: findCards(dir).map(c => parseCard(read(path.join(dir, knowledgeRel(dir), 'foundations', ...c.split('/'))), c)),
    tools: pkgs ? parseTools(read(path.join(dir, knowledgeRel(dir), 'docs', 'tools.md')) ?? '') : null,
    toolsNote: pkgs ? null : 'No package.json in this project.',
    undecidedByChange,
    reports,
    reportsLocal,
    // Archived changes that touched no spec still belong in the history (spec: living-docs "Missing sources degrade").
    noSpecChanges: archives.filter(a => !a.specPaths.length).map(a => ({ folder: a.folder, date: a.date, change: a.change, why: a.why, ...(pictureLinks(a, dir) ? { pictures: pictureLinks(a, dir).files } : {}) })),
  };
}

export const REPORTS_PAGE = ['knowledge', 'reports', 'index.html'];

/** Writes knowledge/docs/index.html. Same sources -> same bytes. A reports-only page from before is removed: the
 *  reports now live in the Reports tab (change-reports D12). */
export function build({ dir }) {
  const m = buildModel({ dir });
  const file = path.join(dir, ...docsPage(dir));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, renderPage(m));
  const old = path.join(dir, ...reportsPage(dir));
  let removed = null, local = null;
  // reports: local -> the reports go to the gitignored reports-only page instead (kit-close D7).
  if (m.reportsLocal) local = writeReportsOnly(dir).rel;
  // Only a page the kit wrote (it carries the kit's meta tag) is removed. A file of the user's at that path stays.
  const oldText = m.reportsLocal ? null : read(old);
  if (oldText != null && oldText.includes(`<meta name="${PAGE_MARK}"`)) {
    fs.rmSync(old);
    try { fs.rmdirSync(path.dirname(old)); } catch { /* not empty: leave the folder */ }
    removed = reportsPage(dir).join('/');
  }
  const pages = Object.values(m.pages);
  return {
    file, removed, local, reports: m.reports.length,
    counts: { specs: pages.length, requirements: pages.reduce((t, p) => t + p.requirements.length, 0), cards: m.cards.length, tools: (m.tools ?? []).reduce((t, g) => t + g.tools.length, 0), undecided: pages.reduce((t, p) => t + p.undecided.length, 0) + Object.values(m.undecidedByChange).reduce((t, l) => t + l.length, 0) },
    warnings: [...m.warnings, ...Object.entries(m.pages).flatMap(([p, pg]) => [
      ...pg.warnings.map(w => `${p}: ${w}`),
      // A Why entry whose requirement was renamed or removed shows on the page only; say it here too (L33).
      ...pg.orphanWhy.map(o => `${p}: the Why entry "${o.requirement}" matches no requirement in the spec. Rename it to match one, or remove it`),
    ])],
  };
}

/** The page for /kit:report (spec: change-reports "Reports page without living docs"): the docs page when the project
 *  uses the living docs (knowledge/docs/), else knowledge/reports/index.html with the Reports tab only. Never creates
 *  knowledge/docs/. Returns { file, lines } for the CLI. */
export function buildReports({ dir }) {
  if (fs.existsSync(path.join(dir, knowledgeRel(dir), 'docs'))) {
    const r = build({ dir });
    return { file: r.file, lines: buildLines(dir, r) };
  }
  const r = writeReportsOnly(dir);
  return { file: r.file, lines: [`wrote ${r.rel}: ${r.reports} report${r.reports === 1 ? '' : 's'} (no living docs here, so the page has the Reports tab only)`] };
}

/** knowledge/reports/index.html with the Reports tab only: a project without the living docs, or reports kept local. */
function writeReportsOnly(dir) {
  const reports = findReports(dir);
  const pkgName = readPackages(dir)?.name ?? null;
  const file = path.join(dir, ...reportsPage(dir));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, renderPage({ title: pkgName || path.basename(path.resolve(dir)), reportsOnly: true, reports, builtFrom: archiveFolders(dir)[0] ?? null }));
  return { file, rel: reportsPage(dir).join('/'), reports: reports.length };
}

function buildLines(dir, r) {
  return [
    `wrote ${posix(path.relative(dir, r.file))}: ${r.counts.specs} specs, ${r.counts.requirements} requirements, ${r.counts.cards} cards, ${r.counts.tools} tools, ${r.counts.undecided} undecided, ${r.reports} report${r.reports === 1 ? '' : 's'}`,
    ...(r.removed ? [`removed ${r.removed}: the reports are now in the docs page's Reports tab`] : []),
    ...(r.local ? [`wrote ${r.local}: reports are kept local here (reports: local), so the docs page has no Reports tab`] : []),
    ...r.warnings.map(w => `warning: ${w}`),
  ];
}

function scanSummary(s) {
  const L = [`specs: ${s.specs.length}${s.scope ? ` starting with "${s.scope}"` : ''}`, `notes missing: ${s.notes.missing.length ? s.notes.missing.join(', ') : 'none'}`,
    `notes stale: ${s.notes.stale.length ? s.notes.stale.map(n => `${n.path} (since ${n.since})`).join(', ') : 'none'}`,
    `notes without an intro (title, In short): ${s.notes.noIntro.length ? s.notes.noIntro.join(', ') : 'none'}`,
    s.tools ? `tools not in inventory: ${s.tools.unlisted.join(', ') || 'none'}; gone: ${s.tools.gone.join(', ') || 'none'}` : s.scope ? 'tools: not checked in a scan for one feature' : 'tools: no package.json',
    `cards: ${s.cards.length}`, `page: ${s.page.exists ? (s.page.stale ? `stale (built from ${s.page.builtFrom ?? 'unknown'})` : 'up to date') : 'not built'}`];
  return L.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const dir = path.resolve(opt('--dir') ?? '.');
  try {
    if (args[0] === 'build') { for (const l of buildLines(dir, build({ dir }))) console.log(l); }
    else if (args[0] === 'scan') {
      if (args.includes('--spec') && (opt('--spec') === undefined || opt('--spec').startsWith('--'))) throw new Error('--spec needs a spec path or prefix, e.g. --spec canvas');
      const s = scan({ dir, spec: opt('--spec') }); console.log(args.includes('--json') ? JSON.stringify(s, null, 2) : scanSummary(s)); }
    else throw new Error('usage: docs.mjs <scan [--spec <prefix>]|build> --dir <project> [--json]');
  } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 1; }
}
