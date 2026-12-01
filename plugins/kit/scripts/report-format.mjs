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

/** A Markdown table (header, separator, rows) in a section, or null; text around it is kept. */
function splitTable(body) {
  const L = body.split('\n');
  const start = L.findIndex((l, i) => /^\s*\|.*\|\s*$/.test(l) && /^\s*\|?\s*:?-{3,}/.test(L[i + 1] ?? ''));
  if (start < 0) return { text: body.trim(), table: null };
  let end = start + 2;
  while (end < L.length && /^\s*\|.*\|\s*$/.test(L[end])) end++;
  const cells = l => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
  const table = { headers: cells(L[start]), rows: L.slice(start + 2, end).map(cells) };
  const text = [...L.slice(0, start), ...L.slice(end)].join('\n').trim();
  return { text, table };
}

/**
 * Parses a report.md: { change, date, mode, categories, title, sections: [{ key|null, title, detailed, text, table }] }.
 * Sections stay in file order; an unknown heading has key null and is kept as plain text, never dropped.
 */
export function parseReport(text) {
  const { fields, body } = frontBlock(text);
  const out = {
    change: fields.change ?? '', date: fields.date ?? '', mode: MODES.includes(fields.mode) ? fields.mode : 'short',
    categories: listValue(fields.categories), title: '', sections: [],
  };
  let cur = null;
  for (const line of lines(body)) {
    const h1 = /^#\s+(.*)$/.exec(line);
    if (h1 && !out.title && !cur) { out.title = h1[1].trim(); continue; }
    const h = /^##\s+(.*)$/.exec(line);
    if (h && !line.startsWith('###')) {
      const title = h[1].trim();
      const known = BY_TITLE.get(title.toLowerCase());
      cur = { key: known?.key ?? null, title: known?.title ?? title, detailed: !!known?.detailed, raw: [] };
      out.sections.push(cur);
      continue;
    }
    if (cur) cur.raw.push(line);
  }
  out.sections = out.sections.map(({ raw, ...s }) => ({ ...s, ...splitTable(raw.join('\n')) }));
  return out;
}
