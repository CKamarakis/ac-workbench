// /kit:report: facts for a change report, keeping report.md, and the reports page (change-reports design D1-D5, D12;
// spec: change-reports). The facts are collected here at no token cost; the skill writes only the prose. Zero dependencies.
// Usage: node report.mjs <command> --dir <project> [--json]
//   facts --change <name>                          the change (active or archived, with or without its date) and its facts
//   keep --change <name> --file <draft.md> [--replace] [--reports commit|local]   write <change folder>/report.md (refuses to
//        overwrite without --replace; with no reports setting yet it saves "local", the default, unless --reports says otherwise)
//   visibility                                     is the GitHub repo public, and the project's reports setting
//   reports --set commit|local                     change the setting later (local adds .gitignore lines, commit removes them)
//   build                                          the page: docs page when knowledge/docs/ exists, else knowledge/reports/index.html
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readState, result, deltaRequirements } from './verify.mjs';
import { readDecisions } from './decisions.mjs';
import { COUNTED, JUDGED, CATEGORIES, MODES, SECTIONS, frontBlock, listValue, parseReport } from './report-format.mjs';
import { reportsSetting } from './docs.mjs';
import { locate } from './locate.mjs';
import { knowledgeRel } from './knowledge.mjs';
let gitPath; // git through locate: on Windows it may not be on the agent's PATH
const gitBin = () => (gitPath ??= locate('git')?.path ?? 'git');

const DATED = /^(\d{4}-\d{2}-\d{2})-(.+)$/;
const NAME = /^(\d{4}-\d{2}-\d{2}-)?[a-z0-9][a-z0-9-]*$/;
const dirs = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };

/**
 * The change by name: an active change by its folder name first (it wins over an archived one with the same name),
 * else an archived one by its name with or without the date prefix. Errors when none matches, or when a bare name
 * matches more than one archived change. { change, folder, rel, path, archived, date }.
 */
export function findChange(dir, name) {
  if (!name || !NAME.test(name)) throw new Error('--change <name> is required (kebab-case, with or without the date)');
  const root = path.join(dir, 'openspec', 'changes');
  const at = rel => path.join(dir, ...rel.split('/'));
  if (name !== 'archive' && dirs(root).includes(name)) {
    const rel = `openspec/changes/${name}`;
    return { change: name, folder: name, rel, archived: false, date: null, path: at(rel) };
  }
  const hits = [];
  for (const n of dirs(path.join(root, 'archive'))) {
    const m = DATED.exec(n);
    if (n === name || (m && m[2] === name)) hits.push({ change: m ? m[2] : n, folder: n, rel: `openspec/changes/archive/${n}`, archived: true, date: m ? m[1] : null });
  }
  if (!hits.length) throw new Error(`change not found: ${name} (looked in openspec/changes/ and openspec/changes/archive/)`);
  if (hits.length > 1) throw new Error(`more than one archived change is called "${name}": ${hits.map(h => h.folder).join(', ')}. Name it with its date.`);
  return { ...hits[0], path: at(hits[0].rel) };
}

const read = f => { try { return fs.readFileSync(f, 'utf8').replace(/^﻿/, ''); } catch { return null; } };
const SOURCES = ['proposal.md', 'design.md', 'tasks.md', 'decisions.md', 'verify.md'];

function tasksDone(text) {
  if (text == null) return null;
  const boxes = [...text.matchAll(/^\s*-\s+\[([ xX])\]/gm)];
  return { done: boxes.filter(b => b[1] !== ' ').length, total: boxes.length };
}

const git = (dir, args) => { const r = spawnSync(gitBin(), args, { cwd: dir, encoding: 'utf8' }); return r.status === 0 ? r.stdout : null; };

/**
 * The change's commits, oldest first, from its active and its archived folder paths. Only this change's: from its
 * `created:` date on, and for an archived one up to the commit that archived it, so another change that once had
 * the same name doesn't count.
 */
function commits(dir, c, created) {
  const paths = [`openspec/changes/${c.change}`, ...(c.archived ? [c.rel] : [])];
  const range = [];
  if (c.archived) {
    const added = (git(dir, ['log', '--diff-filter=A', '--format=%H', '--', c.rel]) ?? '').split(/\r?\n/).filter(Boolean);
    if (added.length) range.push(added.at(-1));
  }
  const since = /^\d{4}-\d{2}-\d{2}$/.test(created ?? '') ? [`--since=${created}T00:00:00`] : [];
  const out = git(dir, ['log', '--reverse', '--format=%h%x09%cs%x09%s', ...since, ...range, '--', ...paths]);
  if (out == null) return [];
  return out.split(/\r?\n/).filter(Boolean).map(l => { const [hash, date, ...s] = l.split('\t'); return { hash, date, subject: s.join('\t') }; });
}

const FINDING_SOURCES = ['security', 'code', 'spec', 'probe', 'ui', 'browser'];
const BY_PREFIX = { S: 'security', C: 'code', V: 'spec', X: 'probe', I: 'ui', B: 'browser' };

/** Everything a report needs that a script can count (spec: change-reports "Facts collected without the AI"). */
export function facts({ dir, change }) {
  const c = findChange(dir, change);
  const file = f => path.join(c.path, f);
  const missing = SOURCES.filter(f => !fs.existsSync(file(f)));
  const meta = read(file('.openspec.yaml')) ?? '';
  const skipSpecs = /^\s*skip_specs:\s*true\b/m.test(meta);
  const delta = fs.existsSync(file('specs')) ? deltaRequirements(file('specs')) : null;
  const specs = skipSpecs || !delta || !delta.capabilities.length ? null : delta;
  const counts = specs ? { added: specs.added, changed: specs.modified, removed: specs.removed, renamed: specs.renamed } : null;
  const counted = counts ? COUNTED.filter(k => counts[k.toLowerCase()] > 0) : [];

  // A report whose data lacks the parts every kit report has (a hand edit, an older or foreign format) is unreadable.
  const raw = readState(file('verify.md'));
  const vState = raw && Array.isArray(raw.items) ? { ...raw, overrides: Array.isArray(raw.overrides) ? raw.overrides : [] } : null;
  const verify = vState ? {
    result: result(vState), date: vState.date ?? null, commit: vState.commit ?? null,
    tests: (vState.tests ?? []).map(t => ({ script: t.script, result: t.result })),
    reviews: vState.reviews ?? {},
    findings: [
      ...(vState.items ?? []).filter(i => FINDING_SOURCES.includes(i.source)).map(i => ({ id: i.id, source: i.source, severity: i.severity ?? null, level: i.level, text: i.detail ?? i.what, outcome: (vState.overrides ?? []).some(o => o.item === i.id) ? 'overridden' : 'open' })),
      ...(vState.resolved ?? []).map(r => ({ id: r.item, source: BY_PREFIX[r.item[0]] ?? 'review', severity: null, level: null, text: r.detail || r.what, outcome: `resolved: ${r.note}` })),
    ],
    overrides: vState.overrides ?? [],
    ok: vState.ok ?? null,
  } : { result: fs.existsSync(file('verify.md')) ? 'unreadable' : 'missing' };
  const sources = SOURCES.filter(f => !missing.includes(f) && !(f === 'verify.md' && !vState));
  if (!vState && fs.existsSync(file('verify.md'))) missing.push('verify.md (not the kit\'s, or unreadable)');
  const created = /^\s*created:\s*(\S+)/m.exec(meta)?.[1] ?? null;

  const dState = readDecisions(file('decisions.md'));
  const decisions = dState ? (dState.items ?? []).map(i => ({ id: i.id, kind: i.kind, text: i.text, status: i.status, answer: i.answer ?? null, written: i.written ?? null })) : null;

  return {
    change: c.change, folder: c.folder, rel: c.rel, archived: c.archived, date: c.date,
    report: fs.existsSync(file('report.md')) ? `${c.rel}/report.md` : null,
    sources: sources.map(f => `${c.rel}/${f}`),
    missing,
    tasks: tasksDone(read(file('tasks.md'))),
    skipSpecs,
    capabilities: specs ? specs.capabilities : [],
    counts,
    counted,
    // An active change gets a report only after a passing or overridden verify (change-reports D10).
    reportable: c.archived || verify.result === 'pass' || verify.result === 'overridden',
    verify,
    decisions,
    commits: commits(dir, c, created),
  };
}

// ---------- visibility (kit-close D7; spec: change-reports "Report visibility asked once", "Local reports stay out of git")

export const LOCAL_IGNORE = ['# kit: reports kept local (.claude/kit.json "reports": "local")', 'openspec/changes/**/report.md', 'knowledge/reports/'];
/** The same lines for a project, with its own knowledge folder. */
export const localIgnore = dir => [LOCAL_IGNORE[0], LOCAL_IGNORE[1], `${knowledgeRel(dir)}/reports/`];

/** Is the GitHub repo behind `origin` public? 'public', 'private' or 'unknown' (no gh, no GitHub remote, an error). */
export function repoVisibility(dir, run = (cmd, args) => spawnSync(cmd, args, { cwd: dir, encoding: 'utf8', timeout: 20000 })) {
  if (git(dir, ['remote', 'get-url', 'origin']) == null) return { visibility: 'unknown', why: 'no origin remote' };
  let gh = 'gh';
  try { gh = locate('gh')?.path ?? 'gh'; } catch { /* PATH */ }
  const r = run(gh, ['repo', 'view', '--json', 'visibility', '-q', '.visibility']);
  if (!r || r.status !== 0) {
    const why = r?.error ? (r.error.code === 'ENOENT' ? 'gh not found' : r.error.code === 'ETIMEDOUT' ? 'gh timed out' : `gh failed (${r.error.code ?? r.error.message})`)
      : (String(r?.stderr ?? '').split(/\r?\n/)[0] || 'gh failed');
    return { visibility: 'unknown', why };
  }
  const v = String(r.stdout ?? '').trim().toLowerCase();
  return v === 'public' || v === 'private' || v === 'internal' ? { visibility: v === 'internal' ? 'private' : v, why: null } : { visibility: 'unknown', why: `gh said "${v}"` };
}

/** Reports git tracks now: what stays in the history when the user picks local (decision D3). */
export function trackedReports(dir) {
  return (git(dir, ['ls-files', '--', 'openspec/changes/*/report.md', 'openspec/changes/archive/*/report.md']) ?? '').split(/\r?\n/).filter(Boolean);
}

/** Saves `reports` in .claude/kit.json and keeps .gitignore in step: local adds LOCAL_IGNORE, commit removes it. */
export function saveReportsSetting(dir, value) {
  if (value !== 'commit' && value !== 'local') throw new Error('--reports must be commit or local');
  const L = localIgnore(dir);
  const stampFile = path.join(dir, '.claude', 'kit.json');
  let stamp = {};
  if (fs.existsSync(stampFile)) {
    // Never write over a kit.json that can't be read: that would lose every other saved setting (code review).
    try { stamp = JSON.parse(fs.readFileSync(stampFile, 'utf8').replace(/^\uFEFF/, '')); } catch { throw new Error(".claude/kit.json isn't valid JSON, so the reports setting wasn't saved: fix the file, then run it again"); }
  }
  stamp.reports = value;
  fs.mkdirSync(path.dirname(stampFile), { recursive: true });
  fs.writeFileSync(stampFile, JSON.stringify(stamp, null, 2) + '\n');
  const ignFile = path.join(dir, '.gitignore');
  const ign = read(ignFile) ?? '';
  const eol = /\r\n/.test(ign) ? '\r\n' : '\n'; // keep the file's own line endings (code review C8)
  const lines = ign.replace(/\r\n/g, '\n').split('\n');
  let changed = false, next = ign;
  // The kit's block: its comment line and the kit lines right under it. Only that block is ever removed, so a
  // matching line the user wrote elsewhere stays.
  const head = lines.indexOf(L[0]);
  if (value === 'local' && !L.slice(1).every(l => lines.includes(l))) {
    next = ign.replace(/\s*$/, ign.trim() ? eol + eol : '') + L.filter(l => !lines.includes(l)).join(eol) + eol;
    changed = true;
  } else if (value === 'commit' && head >= 0) {
    let end = head + 1;
    while (end < lines.length && L.slice(1).includes(lines[end])) end++;
    next = lines.filter((_, i) => i < head || i >= end).join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '\n').replace(/\n/g, eol);
    changed = true;
  }
  if (changed) fs.writeFileSync(ignFile, next);
  return { reports: value, gitignore: changed, tracked: value === 'local' ? trackedReports(dir) : [] };
}

/** Checks a draft's front block and writes <change folder>/report.md (spec: change-reports "Keep writes the report file"). */
export function keep({ dir, change, file: draft, replace = false, reports, run }) {
  if (reports && reports !== 'commit' && reports !== 'local') throw new Error('--reports must be commit or local');
  const c = findChange(dir, change);
  const text = read(path.resolve(dir, draft ?? ''));
  if (text == null) throw new Error(`--file <draft.md> is required and must exist (${draft ?? 'none given'})`);
  const { fields, hasBlock } = frontBlock(text);
  if (!hasBlock) throw new Error('the draft has no front block (--- change, date, mode, categories ---)');
  for (const k of ['change', 'date', 'mode', 'categories']) if (!(k in fields)) throw new Error(`the front block is missing "${k}"`);
  if (fields.change !== c.change) throw new Error(`the front block names change "${fields.change}", not "${c.change}"`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.date)) throw new Error(`date must be YYYY-MM-DD, got "${fields.date}"`);
  if (!MODES.includes(fields.mode)) throw new Error(`mode must be short or detailed, got "${fields.mode}"`);
  const cats = listValue(fields.categories);
  const unknown = cats.filter(x => !CATEGORIES.includes(x));
  if (unknown.length) throw new Error(`unknown categor${unknown.length === 1 ? 'y' : 'ies'}: ${unknown.join(', ')}. Use ${JUDGED.join(', ')} (confirmed) or ${COUNTED.join(', ')} (counted).`);
  // Counted categories come from the facts, never from the draft (spec: change-reports "Report categories"), and an
  // active change needs a passing or overridden verify (D10).
  const f = facts({ dir, change: c.folder });
  if (!f.reportable) throw new Error(`${c.change} isn't verified yet (verify: ${f.verify.result}): run /kit:verify first`);
  const counted = cats.filter(x => COUNTED.includes(x));
  if (counted.join() !== f.counted.join()) throw new Error(`counted categories must be exactly what the specs count: ${f.counted.join(', ') || 'none'} (the draft has ${counted.join(', ') || 'none'})`);
  // The page reads fixed headings: every section of the mode, in its order. A heading of the user's own may sit anywhere.
  const known = parseReport(text).sections.filter(s => s.key).map(s => s.key);
  const want = SECTIONS.filter(s => fields.mode === 'detailed' || !s.detailed);
  const missing = want.filter(s => !known.includes(s.key)).map(s => s.title);
  if (missing.length) throw new Error(`the draft is missing ${missing.length === 1 ? 'a section' : 'sections'} for a ${fields.mode} report: ${missing.join(', ')}`);
  const order = known.filter(k => want.some(s => s.key === k));
  if (order.join() !== want.map(s => s.key).join()) throw new Error(`the sections must be in this order: ${want.map(s => s.title).join(', ')}`);
  const out = path.join(c.path, 'report.md');
  let st = null;
  try { st = fs.lstatSync(out); } catch { /* none yet */ }
  if (st && !st.isFile()) throw new Error(`${c.rel}/report.md is not a plain file (a link or a folder): remove it by hand first`);
  const existed = !!st;
  if (existed && !replace) throw new Error(`${c.rel}/report.md already exists: ask the user, then re-run with --replace`);
  // Reports are local unless the project chose to commit them (spec: change-reports "Reports local by default").
  // The default is saved at the first keep, after every other check, so it is set once and never asked.
  let saved = null, defaulted = false;
  if (reports) saved = saveReportsSetting(dir, reports);
  else if (!reportsSetting(dir)) { saved = saveReportsSetting(dir, 'local'); defaulted = true; }
  fs.writeFileSync(out, text.replace(/\r\n?/g, '\n'));
  return { file: out, rel: `${c.rel}/report.md`, replaced: existed, reports: saved?.reports ?? null, defaulted, tracked: saved?.tracked ?? [] };
}

function factsText(f) {
  const L = [
    `change: ${f.change}${f.archived ? ` (archived ${f.date ?? ''}, ${f.folder})` : ' (active)'}`,
    `verify: ${f.verify.result}${f.reportable ? '' : ' -> no report until /kit:verify passes'}`,
    `specs: ${f.skipSpecs ? 'none (skip_specs)' : f.counts ? `${f.capabilities.length} capabilities (${f.capabilities.join(', ')}); added ${f.counts.added}, changed ${f.counts.changed}, removed ${f.counts.removed}, renamed ${f.counts.renamed}` : 'no delta specs'}`,
    `tasks: ${f.tasks ? `${f.tasks.done}/${f.tasks.total}` : 'no tasks.md'}`,
    `decisions: ${f.decisions ? f.decisions.length : 'no decision record'}`,
    `commits: ${f.commits.length}`,
    `missing sources: ${f.missing.length ? f.missing.join(', ') : 'none'}`,
    `report.md: ${f.report ?? 'not kept'}`,
  ];
  return L.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const dir = path.resolve(opt('--dir') ?? '.');
  const json = args.includes('--json');
  try {
    if (args[0] === 'facts') { const f = facts({ dir, change: opt('--change') }); console.log(json ? JSON.stringify(f, null, 2) : factsText(f)); }
    else if (args[0] === 'keep') {
      const r = keep({ dir, change: opt('--change'), file: opt('--file'), replace: args.includes('--replace'), reports: opt('--reports') });
      if (r.defaulted) console.log('reports are kept local by default: saved "reports": "local" in .claude/kit.json and the local-report lines in .gitignore. To commit them with the project instead: report.mjs reports --set commit');
      else if (r.reports) console.log(`saved "reports": "${r.reports}" in .claude/kit.json${r.reports === 'local' ? ' and the local-report lines in .gitignore' : ''}`);
      if (r.tracked.length) console.log(`already in git (they stay in its history and on the remote): ${r.tracked.join(', ')}. Offer to stop tracking them (git rm --cached), on a yes`);
      console.log(`${r.replaced ? 'replaced' : 'wrote'} ${r.rel}`);
    }
    else if (args[0] === 'visibility') {
      const v = repoVisibility(dir);
      const s = reportsSetting(dir);
      console.log(json ? JSON.stringify({ ...v, reports: s, tracked: trackedReports(dir) }) : `repo: ${v.visibility}${v.why ? ` (${v.why})` : ''}\nreports setting: ${s ?? 'not asked yet'}`);
    }
    else if (args[0] === 'reports') { const r = saveReportsSetting(dir, opt('--set')); console.log(`saved "reports": "${r.reports}"${r.gitignore ? '. .gitignore updated' : ''}${r.tracked.length ? `\nalready in git: ${r.tracked.join(', ')}` : ''}`); }
    else if (args[0] === 'build') { const { buildReports } = await import('./docs.mjs'); const r = buildReports({ dir }); for (const l of r.lines) console.log(l); }
    else throw new Error('usage: report.mjs <facts|keep|build|visibility|reports> --dir <project> [--change <name>] [--file <draft.md>] [--replace] [--reports commit|local] [--set commit|local] [--json]');
  } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 1; }
}
