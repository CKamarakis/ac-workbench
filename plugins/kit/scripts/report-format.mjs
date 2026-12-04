// report.md format (change-reports design D2; spec: change-reports "Report file format", "Report categories").
// Plain Markdown: a front block (change, date, mode, categories), then fixed `## ` headings in mode order.
// A heading the page doesn't know is kept in place as plain text. Shared by report.mjs and docs.mjs. Zero dependencies.

/** Counted from the delta spec headers (after Keep a Changelog). */
export const COUNTED = ['Added', 'Changed', 'Removed', 'Renamed'];
/** Named by the AI in the draft, confirmed by the user before keep. */
export const JUDGED = ['Feature', 'Fix', 'Migration', 'Breaking', 'Tool update', 'Security', 'Docs'];
export const CATEGORIES = [...COUNTED, ...JUDGED];
export const MODES = ['short', 'detailed'];

/** Known sections in mode order; `detailed: true` ones show only in the detailed view. */
export const SECTIONS = [
  { key: 'what', title: 'What' },
  { key: 'why', title: 'Why' },
  { key: 'know', title: 'You should know' },
  { key: 'open', title: 'Still open' },
  { key: 'checked', title: 'How it was checked' },
  { key: 'capabilities', title: 'Capabilities' },
  { key: 'decisions', title: 'Decisions', detailed: true },
  { key: 'drift', title: 'Different from the plan', detailed: true },
  { key: 'findings', title: 'Review findings', detailed: true },
  { key: 'loose', title: 'Loose ends', detailed: true },
];
const BY_TITLE = new Map(SECTIONS.map(s => [s.title.toLowerCase(), s]));

const lines = text => String(text ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');

/** `categories: [A, B]` or `categories: A, B` -> ['A', 'B']. */
export const listValue = v => String(v ?? '').trim().replace(/^\[|\]$/g, '').split(',').map(x => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);

/** The front block as { fields, body }; fields are simple `key: value` lines. */
export function frontBlock(text) {
  const t = lines(text).join('\n');
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(t);
  const fields = {};
  if (m) for (const l of m[1].split('\n')) { const kv = /^([\w-]+):\s*(.*)$/.exec(l); if (kv) fields[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, ''); }
  return { fields, hasBlock: !!m, body: m ? t.slice(m[0].length) : t };
}

const FENCE = /^\s*(```|~~~)/;
const SEP = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const cells = l => l.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));

/**
 * A section body as parts in order: text, tables (header, separator, rows; a row may leave out the outer pipes)
 * and fenced code. Every table and code block is kept, none is turned into plain text.
 */
export function sectionParts(body) {
  const L = body.split('\n');
  const parts = [];
  let text = [];
  const flush = () => { const t = text.join('\n').trim(); if (t) parts.push({ type: 'text', text: t }); text = []; };
  for (let i = 0; i < L.length; i++) {
    const line = L[i];
    if (FENCE.test(line)) {
      const mark = FENCE.exec(line)[1];
      const code = [];
      let j = i + 1;
      while (j < L.length && !L[j].trim().startsWith(mark)) code.push(L[j++]);
      flush();
      parts.push({ type: 'code', text: code.join('\n') });
      i = j;
      continue;
    }
    const sub = /^#{3,6}\s+(.*)$/.exec(line);
    if (sub) { flush(); parts.push({ type: 'heading', text: sub[1].trim() }); continue; }
    if (line.includes('|') && SEP.test(L[i + 1] ?? '') && L[i + 1].includes('-')) {
      flush();
      const table = { type: 'table', headers: cells(line), rows: [] };
      let j = i + 2;
      while (j < L.length && L[j].trim() && L[j].includes('|')) table.rows.push(cells(L[j++]));
      parts.push(table);
      i = j - 1;
      continue;
    }
    text.push(line);
  }
  flush();
  return parts;
}

/**
 * Parses a report.md: { change, date, mode, categories, title, sections: [{ key|null, title, detailed, text, table, parts }] }.
 * Sections stay in file order. An unknown heading has key null and is kept as plain text. Text before the first
 * section is kept as a section with no title. A `#` line inside a fenced code block is text, never a heading.
 * `text` joins the section's text parts and `table` is its first table; `parts` has everything in order.
 */
export function parseReport(text) {
  const { fields, body } = frontBlock(text);
  const out = {
    change: fields.change ?? '', date: fields.date ?? '', mode: MODES.includes(fields.mode) ? fields.mode : 'short',
    categories: listValue(fields.categories), title: '', sections: [],
  };
  const lead = { key: null, title: '', detailed: false, raw: [] };
  let cur = lead, fence = null;
  for (const line of lines(body)) {
    if (fence) { if (line.trim().startsWith(fence)) fence = null; cur.raw.push(line); continue; }
    if (FENCE.test(line)) { fence = FENCE.exec(line)[1]; cur.raw.push(line); continue; }
    const h1 = /^#\s+(.*)$/.exec(line);
    if (h1 && !out.title && cur === lead && !lead.raw.some(l => l.trim())) { out.title = h1[1].trim(); continue; }
    const h = /^##\s+(.*)$/.exec(line);
    if (h) {
      const title = h[1].trim();
      const known = BY_TITLE.get(title.toLowerCase());
      cur = { key: known?.key ?? null, title: known?.title ?? title, detailed: !!known?.detailed, raw: [] };
      out.sections.push(cur);
      continue;
    }
    cur.raw.push(line);
  }
  if (lead.raw.some(l => l.trim())) out.sections.unshift(lead);
  out.sections = out.sections.map(({ raw, ...s }) => {
    const parts = sectionParts(raw.join('\n'));
    return { ...s, text: parts.filter(p => p.type !== 'table').map(p => p.text).join('\n\n'), table: parts.find(p => p.type === 'table') ?? null, parts };
  });
  return out;
}

