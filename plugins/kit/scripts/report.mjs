// /kit:report: facts for a change report, keeping report.md, and the reports page (change-reports design D1-D5, D12;
// spec: change-reports). The facts are collected here at no token cost; the skill writes only the prose. Zero dependencies.
// Usage: node report.mjs <command> --dir <project> [--json]
//   facts --change <name>                          the change (active or archived, with or without its date) and its facts
//   keep --change <name> --file <draft.md> [--replace]   write <change folder>/report.md (refuses to overwrite without --replace)
//   build                                          the page: docs page when knowledge/docs/ exists, else knowledge/reports/index.html
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readState, result, deltaRequirements } from './verify.mjs';
import { readDecisions } from './decisions.mjs';
import { COUNTED, JUDGED, CATEGORIES, MODES, frontBlock, listValue } from './report-format.mjs';

const posix = p => p.split(path.sep).join('/');
const DATED = /^(\d{4}-\d{2}-\d{2})-(.+)$/;
const NAME = /^(\d{4}-\d{2}-\d{2}-)?[a-z0-9][a-z0-9-]*$/;
const dirs = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };

/**
 * The change by name, active or archived; an archived one by its name with or without the date prefix.
 * Errors when none or more than one matches. { change, folder, rel, path, archived, date }.
 */
export function findChange(dir, name) {
  if (!name || !NAME.test(name)) throw new Error('--change <name> is required (kebab-case, with or without the date)');
  const root = path.join(dir, 'openspec', 'changes');
  const bare = DATED.exec(name)?.[2] ?? name;
  const hits = [];
  for (const n of dirs(root)) if (n !== 'archive' && n === name) hits.push({ change: n, folder: n, rel: `openspec/changes/${n}`, archived: false, date: null });
  for (const n of dirs(path.join(root, 'archive'))) {
    const m = DATED.exec(n);
    if (n === name || (m && m[2] === bare && !DATED.test(name))) hits.push({ change: m ? m[2] : n, folder: n, rel: `openspec/changes/archive/${n}`, archived: true, date: m ? m[1] : null });
  }
  if (!hits.length) throw new Error(`change not found: ${name} (looked in openspec/changes/ and openspec/changes/archive/)`);
  if (hits.length > 1) throw new Error(`more than one change matches "${name}": ${hits.map(h => h.rel).join(', ')}. Name it with its date.`);
  return { ...hits[0], path: path.join(dir, ...hits[0].rel.split('/')) };
}

const read = f => { try { return fs.readFileSync(f, 'utf8').replace(/^﻿/, ''); } catch { return null; } };
const SOURCES = ['proposal.md', 'design.md', 'tasks.md', 'decisions.md', 'verify.md'];

function tasksDone(text) {
  if (text == null) return null;
  const boxes = [...text.matchAll(/^\s*-\s+\[([ xX])\]/gm)];
  return { done: boxes.filter(b => b[1] !== ' ').length, total: boxes.length };
}

/** The change's commits, oldest first, from both its active and its archived folder paths. */
function commits(dir, c) {
  const paths = [`openspec/changes/${c.change}`, ...(c.archived ? [c.rel] : [])];
  const r = spawnSync('git', ['log', '--reverse', '--format=%h%x09%cs%x09%s', '--', ...paths], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) return [];
  return r.stdout.split(/\r?\n/).filter(Boolean).map(l => { const [hash, date, ...s] = l.split('\t'); return { hash, date, subject: s.join('\t') }; });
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

  const vState = readState(file('verify.md'));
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
  if (vState === null && fs.existsSync(file('verify.md')) && !missing.includes('verify.md')) missing.push('verify.md (not the kit\'s, or unreadable)');

  const dState = readDecisions(file('decisions.md'));
  const decisions = dState ? (dState.items ?? []).map(i => ({ id: i.id, kind: i.kind, text: i.text, status: i.status, answer: i.answer ?? null, written: i.written ?? null })) : null;

  return {
    change: c.change, folder: c.folder, rel: c.rel, archived: c.archived, date: c.date,
    report: fs.existsSync(file('report.md')) ? `${c.rel}/report.md` : null,
    sources: SOURCES.filter(f => !missing.includes(f)).map(f => `${c.rel}/${f}`),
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
    commits: commits(dir, c),
  };
}

/** Checks a draft's front block and writes <change folder>/report.md (spec: change-reports "Keep writes the report file"). */
export function keep({ dir, change, file: draft, replace = false }) {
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
  const out = path.join(c.path, 'report.md');
  const existed = fs.existsSync(out);
  if (existed && !replace) throw new Error(`${c.rel}/report.md already exists: ask the user, then re-run with --replace`);
  fs.writeFileSync(out, text.replace(/\r\n?/g, '\n'));
  return { file: out, rel: `${c.rel}/report.md`, replaced: existed };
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
    else if (args[0] === 'keep') { const r = keep({ dir, change: opt('--change'), file: opt('--file'), replace: args.includes('--replace') }); console.log(`${r.replaced ? 'replaced' : 'wrote'} ${r.rel}`); }
    else if (args[0] === 'build') { const { buildReports } = await import('./docs.mjs'); const r = buildReports({ dir }); for (const l of r.lines) console.log(l); }
    else throw new Error('usage: report.mjs <facts|keep|build> --dir <project> [--change <name>] [--file <draft.md>] [--replace] [--json]');
  } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 1; }
}
