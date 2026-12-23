// /kit:design-system, reuse first in /kit:ready and the design check in /kit:verify: the facts side (design-system
// design D1-D8; spec: design-system). The skills judge and ask. This script lists components, builds the near-copy
// shortlist from code signals, checks DESIGN.md, writes a change's Reuse section and runs Impeccable's design-lookup.
// Zero dependencies.
// Usage: node design-system.mjs <command> --dir <project> [--json]
//   status                                  web-ui? Impeccable installed? DESIGN.md there, and how many entries name no file
//   components                              exported components in UI files, with props, imports and own arrow-key code (D1)
//   shortlist [--files a,b]                 near-copy groups from shared props and own arrow-key code, kept-apart pairs out (D2, D3)
//   check                                   DESIGN.md: entries without a file or over 5 lines, stale references, kept-apart lines, words (D6)
//   reuse --change <name> (--text-file <f> | --declined)   write or replace the change's ## Reuse section (D7)
//   reuse-state --change <name>             is there a Reuse section, and was the first run declined?
//   lookup --term <t>                       Impeccable's design-lookup, through the project's launcher (D1)
//   stories                                 DESIGN.md entries vs story files: missing, unknown, page present? (component-page D3)
//   page-files --font <f> [--heading-font <f>]  copy the component page's helper and font check into .storybook/, never overwriting (component-page D2, D4)
//   storybook-install                        the component page's install command: the Storybook version the kit tested, the lockfile's package manager
//   story-report --file <vitest json>        story tests that failed and accessibility warnings by story, from `--reporter=json` output
//   registered --change <name> --files a,b  each component in the files: registered, local or new, plus ready's register answers still pending (component-page D6)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { classify } from './visual.mjs';
import { findChange } from './report.mjs';
import { webUi } from './project.mjs';
import { localDate } from './local-date.mjs';
import { readLooseEnds } from './loose-ends.mjs';

export const MAX_ENTRY_LINES = 5;
export const MIN_SHARED_PROPS = 3;
export const MAX_GROUPS_SHOWN = 10;
export const KEPT_HEADING = 'Kept apart on purpose';
export const LOCAL_HEADING = 'Local on purpose';
export const IMPECCABLE_INSTALL = 'npx -y impeccable install --providers=claude --scope=project';
/** Props nearly every component takes: sharing them says nothing (D2). */
const COMMON_PROPS = new Set(['children', 'className', 'style', 'id', 'onClick', 'ref', 'key', 'title', 'props', 'rest']);
/** Props Radix and shadcn give every popup, menu and dialog: sharing them never links two components, but they still count
 *  towards a component's size, so leaving them out never makes a popup look small (shortlist-and-storybook-pin D1).
 *  onClose and disabled stay signals. */
const POPUP_PROPS = new Set(['open', 'onOpenChange', 'defaultOpen', 'asChild', 'align', 'alignOffset', 'side', 'sideOffset']);
const SKIP_DIRS = new Set(['node_modules', '.git', '.next', '.nuxt', '.svelte-kit', '.claude', '.impeccable', 'openspec', 'dist', 'build', 'out', 'coverage', 'public', 'knowledge', 'private']);
const COMPONENT_FILE = /\.(tsx|jsx|vue|svelte)$/;
const SINGLE_FILE = /\.(vue|svelte)$/;
/** Framework route files (Next.js app router and the like) take the props the framework gives them: alike by design. */
const ROUTE_FILE = /(^|\/)((page|layout|template|loading|error|global-error|not-found|default|route)\.(tsx|jsx)|\+[\w@.-]+\.svelte)$/;
const TEST = /\.(test|spec|stories)\.\w+$|(^|\/)(tests?|__tests__)\//;

const read = f => { try { return fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''); } catch { return null; } };
const posix = p => p.replace(/\\/g, '/');

// ---------- components (D1)

function walk(dir, rel = '', out = [], keep = COMPONENT_FILE) {
  let entries;
  try { entries = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) walk(dir, r, out, keep); }
    else if (keep.test(e.name)) out.push(r);
  }
  return out;
}

/** Comments out, strings kept (prop names never sit in strings). */
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');

/** The text inside the bracket that opens at `start`, matching nested brackets. */
function bracketed(s, start) {
  const open = s[start], close = { '{': '}', '(': ')', '<': '>', '[': ']' }[open];
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === open) depth++;
    else if (s[i] === close && --depth === 0) return s.slice(start + 1, i);
  }
  return s.slice(start + 1);
}

/** Names at the top level of an object pattern or type body: `{ a, b = 1, c: d, ...rest }` or `{ a: string; b?: number }`. */
export function topLevelKeys(body) {
  let flat = '', depth = 0;
  for (const ch of body) {
    if ('{([<'.includes(ch)) { depth++; continue; }
    if ('})]>'.includes(ch)) { depth = Math.max(0, depth - 1); continue; }
    if (depth === 0) flat += ch;
  }
  const keys = [];
  for (const part of flat.split(/[,;\n]/)) {
    const m = /^\s*(readonly\s+)?([A-Za-z_$][\w$]*)\s*\??\s*(?:[:=]|$)/.exec(part);
    if (m && !/^\s*\.\.\./.test(part)) keys.push(m[2]);
  }
  return [...new Set(keys)];
}

/** Prop names of one component from its parameter: a destructured object, or a named type or interface in the file. */
function propsOf(src, paramText) {
  const p = paramText.trim();
  if (p.startsWith('{')) return topLevelKeys(bracketed(p, 0));
  const t = /^[\w$]+\s*:\s*([A-Z][\w$]*)/.exec(p) ?? /^\s*:\s*([A-Z][\w$]*)/.exec(p);
  if (!t) return [];
  const def = new RegExp(`(?:type\\s+${t[1]}\\s*=\\s*|interface\\s+${t[1]}\\s*(?:extends[^{]*)?)\\{`).exec(src);
  return def ? topLevelKeys(bracketed(src, def.index + def[0].length - 1)) : [];
}

/** A Vue or Svelte file is one component, named after the file (`tone-picker.vue` is `TonePicker`). */
function singleFile(rel, text) {
  const scripts = [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  const src = stripComments(scripts);
  const base = path.posix.basename(posix(rel)).replace(/\.\w+$/, '');
  const name = base.replace(/(^|[-_.\s]+)(\w)/g, (_, __, c) => c.toUpperCase());
  const strings = s => [...s.matchAll(/['"]([\w$]+)['"]/g)].map(m => m[1]);
  let props = [];
  const defineProps = /defineProps\s*(<)?/.exec(src);
  if (defineProps) {
    const at = defineProps.index + defineProps[0].length - 1;
    if (defineProps[1]) {
      // defineProps<{ a: string }>() or defineProps<Props>()
      const close = src.indexOf('>(', at);
      const arg = src.slice(at + 1, close >= 0 ? close : undefined).trim();
      props = arg.startsWith('{') ? topLevelKeys(bracketed(arg, 0)) : propsOf(src, `p: ${arg}`);
    } else {
      const paren = src.indexOf('(', at);
      const arg = bracketed(src, paren).trim();
      props = arg.startsWith('{') ? topLevelKeys(bracketed(arg, 0)) : arg.startsWith('[') ? strings(arg) : [];
    }
  } else if (/\$props\s*\(/.test(src)) {
    // Svelte 5: let { a, b = 1 } = $props()
    const m = /let\s*(\{)[\s\S]*?\}\s*(?::[^=]+)?=\s*\$props\s*\(/.exec(src);
    if (m) props = topLevelKeys(bracketed(src, m.index + m[0].indexOf('{')));
  } else if (/export\s+let\s+/.test(src)) {
    // Svelte 4: export let a; export let b = 1;
    props = [...src.matchAll(/export\s+let\s+([\w$]+)/g)].map(m => m[1]);
  } else {
    // Vue options API: props: { ... } or props: ['a', 'b']
    const m = /\bprops\s*:\s*([[{])/.exec(src);
    if (m) { const body = bracketed(src, m.index + m[0].length - 1); props = m[1] === '{' ? topLevelKeys(body) : strings(body); }
  }
  const imports = [...src.matchAll(/import\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g)].map(m => m[1]);
  const arrowKeys = /ArrowLeft/.test(text) && /ArrowRight/.test(text);
  return [{ name, file: rel, props, imports, arrowKeys, lines: text.split('\n').length }];
}

/** One file's exported components. */
export function componentsIn(rel, text) {
  if (SINGLE_FILE.test(rel)) return singleFile(rel, text);
  const src = stripComments(text);
  const imports = [...src.matchAll(/import\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g)].map(m => m[1]);
  const arrowKeys = /['"`]ArrowLeft['"`]/.test(src) && /['"`]ArrowRight['"`]/.test(src);
  const lines = text.split('\n').length;
  const out = [];
  const add = (name, at) => {
    const paren = src.indexOf('(', at);
    out.push({ name, file: rel, props: paren >= 0 ? propsOf(src, bracketed(src, paren)) : [], imports, arrowKeys, lines });
  };
  for (const m of src.matchAll(/export\s+(?:default\s+)?function\s+([A-Z][\w$]*)/g)) add(m[1], m.index + m[0].length);
  // Components are PascalCase: ALL_CAPS exports are constants.
  // `export const X = (props) =>`, also wrapped: `memo(function X(props)` or `forwardRef((props, ref) =>`.
  for (const m of src.matchAll(/export\s+const\s+([A-Z][\w$]*)\s*(?::[^=]+)?=\s*(?:(?:React\.)?(memo|forwardRef)\s*(<[^>(]*>)?\s*\(\s*(?:function\s*[\w$]*\s*)?)?/g)) {
    // `forwardRef<El, Props>((props, ref) =>` and `memo<Props>(...)`: the props type is the generic's last argument.
    const generic = m[3] ? m[3].slice(1, -1).split(',').map(s => s.trim()).pop() : null;
    if (generic && /^[A-Z][\w$]*$/.test(generic)) { const keys = propsOf(src, `p: ${generic}`); if (keys.length) { out.push({ name: m[1], file: rel, props: keys, imports, arrowKeys, lines }); continue; } }
    add(m[1], m.index + m[0].length);
  }
  // `function Button(props) {...}` exported later with `export { Button }` (shadcn/ui's style).
  const listed = new Set([...src.matchAll(/export\s*\{([^}]*)\}/g)].flatMap(m => m[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0].trim())));
  for (const name of listed) {
    if (!/^[A-Z]/.test(name) || out.some(c => c.name === name)) continue;
    const d = new RegExp(`(?:^|[^\\w$.])(?:function\\s+${name}\\b|const\\s+${name}\\s*(?::[^=]+)?=)`).exec(src);
    if (d) add(name, d.index + d[0].length);
  }
  return out.filter(c => /[a-z]/.test(c.name));
}

/** Every exported component in the project's UI files (visual.mjs classify), tests left out. */
export function components({ dir }) {
  const files = walk(dir).filter(f => !TEST.test(f) && classify(f) === 'ui');
  return files.flatMap(f => componentsIn(f, read(path.join(dir, f)) ?? ''));
}

// ---------- kept apart (D3)

const sections = text => {
  const body = text.replace(/^---\n[\s\S]*?\n---\n?/, '');
  const out = [];
  const re = /^## +(.+)$/gm;
  let m, last = null;
  while ((m = re.exec(body))) { if (last) last.text = body.slice(last.start, m.index); last = { title: m[1].trim(), start: m.index + m[0].length }; out.push(last); }
  if (last) last.text = body.slice(last.start);
  return out;
};

/** The lines of one DESIGN.md section, each with the file names in its code spans. */
const fileLines = (designText, heading) => {
  const s = sections(designText ?? '').find(x => x.title.toLowerCase() === heading.toLowerCase());
  if (!s) return [];
  return s.text.split('\n').filter(l => /^\s*[-*] /.test(l)).map(l => ({
    line: l.trim().replace(/^[-*]\s+/, ''),
    files: [...l.matchAll(/`@?([^`]+)`/g)].map(m => m[1].trim()).filter(f => /[\w-]+\/|\.\w+$/.test(f) || /^[\w.-]+$/.test(f)),
  }));
};

/** The "Kept apart on purpose" lines: each line's file names (code spans). */
export const keptApart = designText => fileLines(designText, KEPT_HEADING);
/** The "Local on purpose" lines (component-page D6): components kept out of the library, never asked about again. */
export const localOnPurpose = designText => fileLines(designText, LOCAL_HEADING);

/** Does a file named in a kept-apart line mean this component file? Matches on the path's end, with or without extension. */
const sameFile = (file, named) => {
  const strip = p => posix(p).replace(/\.\w+$/, '');
  const f = strip(file), n = strip(named);
  return f === n || f.endsWith(`/${n}`);
};
const keptPair = (kept, a, b) => kept.some(k => k.files.some(x => sameFile(a, x)) && k.files.some(x => sameFile(b, x)));
/** Does component c's file import `file`? Import paths are matched on their end (`./plan-card`, `@/components/x`). */
const imports = (c, file) => c.imports.some(s => {
  if (s.startsWith('.')) { const r = path.posix.normalize(path.posix.join(path.posix.dirname(posix(c.file)), s)); return sameFile(file, r) && sameFile(r, file); }
  return /^[@~]\//.test(s) && sameFile(file, s.slice(2));
});

// ---------- shortlist (D2)

/** Near-copy groups. Prop groups: components in different files sharing MIN_SHARED_PROPS+ uncommon props, linked into groups.
 *  The arrow-key group: files with their own ArrowLeft and ArrowRight handling. Imports alone never link. Kept-apart pairs
 *  never link, and a group where every pair is kept apart is dropped. With `files`, only groups touching those files. */
export function shortlist({ dir, files = null, list = null, designText = undefined }) {
  const comps = list ?? components({ dir });
  const kept = keptApart(designText !== undefined ? designText : designSource(dir).text);
  // Groups the user already answered "same thing" or "variant" are open merges in loose ends: never asked again.
  const planned = dir ? plannedMerges(dir) : [];
  const answered = (a, b) => keptPair(kept, a, b) || planned.some(fs_ => fs_.some(x => sameFile(a, x)) && fs_.some(x => sameFile(b, x)));
  const sized = c => c.props.filter(p => !COMMON_PROPS.has(p) && !/^(aria|data)[A-Z-]/.test(p));
  const uncommon = c => sized(c).filter(p => !POPUP_PROPS.has(p));
  const edges = [];
  for (let i = 0; i < comps.length; i++) for (let j = i + 1; j < comps.length; j++) {
    const a = comps[i], b = comps[j];
    // A parent passing its props down to a child it imports isn't a copy (calibration on Acme).
    if (a.file === b.file || answered(a.file, b.file) || imports(a, b.file) || imports(b, a.file) || ROUTE_FILE.test(a.file) || ROUTE_FILE.test(b.file)) continue;
    const ua = uncommon(a), ub = uncommon(b);
    const both = ua.filter(p => ub.includes(p));
    // Small components share few props: 2 that are at least half of the smaller one's props count too (calibration on Acme).
    const small = Math.min(sized(a).length, sized(b).length);
    if (both.length >= MIN_SHARED_PROPS || (both.length >= 2 && both.length * 2 >= small)) edges.push({ i, j, both, strength: both.length / Math.max(1, small) });
  }
  // Every member of a group links to every other member, strongest links first: no chains where A is like B,
  // B like C, and A and C share nothing (calibration on Acme: chains made groups of 16 unrelated board parts).
  const link = new Map(edges.map(e => [`${e.i}:${e.j}`, e]));
  const linkOf = (a, b) => link.get(a < b ? `${a}:${b}` : `${b}:${a}`);
  const groupOf = new Map();
  const sets = [];
  for (const e of [...edges].sort((x, y) => y.strength - x.strength || y.both.length - x.both.length)) {
    const gi = groupOf.get(e.i), gj = groupOf.get(e.j);
    if (gi !== undefined && gi === gj) continue;
    const a = gi !== undefined ? sets[gi] : [e.i], b = gj !== undefined ? sets[gj] : [e.j];
    if (!a.every(x => b.every(y => linkOf(x, y)))) continue;
    const merged = [...a, ...b];
    const at = gi ?? gj ?? sets.length;
    sets[at] = merged;
    if (gi !== undefined && gj !== undefined) sets[gj] = null;
    merged.forEach(x => groupOf.set(x, at));
  }
  const groups = [];
  for (const idx of sets.filter(Boolean)) {
    const props = new Set();
    for (let x = 0; x < idx.length; x++) for (let y = x + 1; y < idx.length; y++) linkOf(idx[x], idx[y]).both.forEach(p => props.add(p));
    let s = 0, n = 0;
    for (let x = 0; x < idx.length; x++) for (let y = x + 1; y < idx.length; y++) { s += linkOf(idx[x], idx[y]).strength; n++; }
    groups.push({ signal: 'shared props', strength: Math.round((s / n) * 100) / 100, why: `shared props: ${[...props].sort().join(', ')}`, members: idx.sort((p, q) => p - q).map(i => ({ name: comps[i].name, file: comps[i].file })) });
  }
  const keyFiles = [...new Set(comps.filter(c => c.arrowKeys).map(c => c.file))];
  // No two members of an arrow-key group may be kept apart or already answered: such a file starts another group.
  const keyGroups = [];
  for (const f of keyFiles) {
    const g = keyGroups.find(g => g.every(o => !answered(f, o)));
    if (g) g.push(f); else keyGroups.push([f]);
  }
  for (const g of keyGroups.filter(g => g.length >= 2)) groups.push({ signal: 'own arrow-key code', strength: null, why: 'each has its own ArrowLeft and ArrowRight handling', members: g.map(f => ({ name: comps.find(c => c.file === f).name, file: f })) });
  const want = files?.map(posix);
  const touched = g => !want || g.members.some(m => want.some(w => posix(m.file) === w || posix(m.file).startsWith(`${w.replace(/\/$/, '')}/`)));
  // Strongest first: share of props in common, then size. The arrow-key group comes after the prop groups.
  const out = groups.filter(touched).sort((a, b) => (b.strength ?? -1) - (a.strength ?? -1) || b.members.length - a.members.length);
  // Every candidate: the agent judges them, then shows the user at most MAX_GROUPS_SHOWN (spec: More than 10 groups).
  return { groups: out, components: comps.length };
}

// ---------- check (D6)

/** The linter's bin, when the project has @google/design.md installed: run with node, never downloaded. */
function linterBin(dir) {
  const pkgDir = path.join(dir, 'node_modules', '@google', 'design.md');
  const pkg = read(path.join(pkgDir, 'package.json'));
  if (!pkg) return null;
  try {
    const bin = JSON.parse(pkg).bin;
    const rel = typeof bin === 'string' ? bin : bin?.designmd ?? Object.values(bin ?? {})[0];
    return rel ? path.join(pkgDir, rel) : null;
  } catch { return null; }
}

// ---------- the full text (impeccable-design-md D1, D2)

/** Impeccable's design-compact leaves this marker in DESIGN.md and moves the full text to FULL_DESIGN (skill-v4.13.20,
 *  crates/context/src/design_compact.rs). Its design-lookup then reads the sections from there, and so does the kit. */
export const MAP_MARKER = '<!-- impeccable:design-map -->';
export const FULL_DESIGN = '.impeccable/design-full.md';

/** Where DESIGN.md's full text is: DESIGN.md, or FULL_DESIGN when DESIGN.md is Impeccable's map and that file exists.
 *  file is relative to dir. File references in either resolve from dir, DESIGN.md's folder. missingFull names
 *  FULL_DESIGN when DESIGN.md is a map without it. text is null with no DESIGN.md. */
export function designSource(dir) {
  const design = read(path.join(dir, 'DESIGN.md'));
  if (design === null || !design.includes(MAP_MARKER)) return { file: 'DESIGN.md', text: design, compacted: false, missingFull: null };
  const full = read(path.join(dir, FULL_DESIGN));
  return full === null
    ? { file: 'DESIGN.md', text: design, compacted: false, missingFull: FULL_DESIGN }
    : { file: FULL_DESIGN, text: full, compacted: true, missingFull: null };
}

/** Facts about DESIGN.md: Components entries without a file or over MAX_ENTRY_LINES, stale @ references, kept-apart lines,
 *  prose words. When the project has Google's linter, its broken-ref findings and errors are added, the rest ignored. */
export function check({ dir, run = spawnSync }) {
  const src = designSource(dir);
  const text = src.text;
  const where = { source: src.file, compacted: src.compacted, missingFull: src.missingFull };
  if (text === null) return { exists: false, ...where, entries: [], noFile: [], long: [], stale: [], kept: [], local: [], words: 0, linter: null };
  const comp = sections(text).find(s => s.title.toLowerCase() === 'components');
  const entries = [];
  if (comp) {
    const re = /^### +(.+)$/gm;
    const heads = [...comp.text.matchAll(re)];
    heads.forEach((h, i) => {
      const body = comp.text.slice(h.index + h[0].length, heads[i + 1]?.index ?? comp.text.length);
      const lines = body.split('\n').filter(l => l.trim()).length;
      const refs = [...body.matchAll(/`@([^`#\s]+\.\w+)(?:#[^`]*)?`/g)].map(m => m[1]);
      entries.push({ heading: h[1].trim(), lines, refs });
    });
  }
  const allRefs = [...text.matchAll(/`@([^`#\s]+\.\w+)(?:#[^`]*)?`/g)].map(m => m[1]);
  const stale = [...new Set(allRefs)].filter(r => !fs.existsSync(path.resolve(dir, r))).map(r => ({ ref: r, entry: entries.find(e => e.refs.includes(r))?.heading ?? null, source: 'kit' }));
  let linter = null;
  const bin = linterBin(dir);
  if (bin) {
    const r = run(process.execPath, [bin, 'lint', '--format', 'json', 'DESIGN.md'], { cwd: dir, encoding: 'utf8' });
    try {
      const found = JSON.parse(r.stdout).findings ?? [];
      const kept = found.filter(f => f.rule === 'broken-ref' || f.severity === 'error');
      linter = { ran: true, ignored: found.length - kept.length, findings: kept.filter(f => f.rule !== 'broken-ref') };
      for (const f of kept.filter(f => f.rule === 'broken-ref')) {
        const m = /`@?([^`]+)`/.exec(f.message ?? '');
        const ref = m ? m[1].replace(/^@/, '') : null;
        if (ref && !stale.some(s => s.ref === ref)) stale.push({ ref, entry: entries.find(e => e.refs.includes(ref))?.heading ?? null, source: 'linter' });
      }
    } catch { linter = { ran: false, why: 'the linter gave no JSON' }; }
  }
  const body = text.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n?/, '');
  return {
    exists: true,
    ...where,
    entries,
    noFile: entries.filter(e => !e.refs.length).map(e => e.heading),
    long: entries.filter(e => e.lines > MAX_ENTRY_LINES).map(e => ({ heading: e.heading, lines: e.lines })),
    stale,
    kept: keptApart(text),
    local: localOnPurpose(text),
    words: body.split(/\s+/).filter(Boolean).length,
    linter,
  };
}

// ---------- status

export function status({ dir }) {
  const w = webUi(dir);
  const impeccable = fs.existsSync(path.join(dir, '.claude', 'skills', 'impeccable'));
  const c = check({ dir, run: () => ({ stdout: '{}' }) });
  return {
    webUi: w.webUi, why: w.why, impeccable, install: impeccable ? null : IMPECCABLE_INSTALL,
    designMd: c.exists, compacted: c.compacted, missingFull: c.missingFull, entries: c.entries.length, noFile: c.noFile.length,
    usable: c.exists && c.entries.length > 0 && c.noFile.length < c.entries.length,
  };
}

// ---------- reuse (D7)

const REUSE = /^## +Reuse[ \t]*$/m;
export const DECLINED = 'No reuse list: first run declined';

function designOf(dir, change) {
  const c = findChange(dir, change);
  const file = path.join(c.path, 'design.md');
  const text = read(file);
  if (text === null) throw new Error(`${c.rel}/design.md doesn't exist: write the design first`);
  return { c, file, text };
}

/** Write or replace the change's ## Reuse section. `declined` writes the one declined line with today's date. */
export function reuse({ dir, change, text = null, declined = false, date = localDate() }) {
  const { c, file, text: design } = designOf(dir, change);
  const body = declined ? `${DECLINED} (${date}).` : String(text ?? '').trim();
  if (!body) throw new Error('--text-file is empty: give the reuse lines, or --declined');
  const section = `## Reuse\n\n${body}\n`;
  const m = REUSE.exec(design);
  let next;
  if (m) {
    const after = design.slice(m.index + m[0].length);
    const end = after.search(/^## /m);
    next = design.slice(0, m.index) + section + (end >= 0 ? `\n${after.slice(end)}` : '');
  } else {
    const safe = /^## +Safeguards[ \t]*$/m.exec(design);
    next = safe ? `${design.slice(0, safe.index)}${section}\n${design.slice(safe.index)}` : `${design.replace(/\s*$/, '')}\n\n${section}`;
  }
  fs.writeFileSync(file, next);
  return { change: c.change, file: posix(path.relative(dir, file)), declined };
}

export function reuseState({ dir, change }) {
  const c = findChange(dir, change);
  const text = read(path.join(c.path, 'design.md'));
  if (text === null) return { change: c.change, section: false, declined: false, noDesign: true };
  const m = REUSE.exec(text);
  if (!m) return { change: c.change, section: false, declined: false };
  const after = text.slice(m.index + m[0].length);
  const end = after.search(/^## /m);
  const body = (end >= 0 ? after.slice(0, end) : after).trim();
  return { change: c.change, section: true, declined: body.startsWith(DECLINED), text: body };
}

// ---------- reuse answers (component-page D6)

/** The answer lines of a Reuse section: `- <name> `@<file>`: use|extend|register|local`. Other lines (near-copies) are skipped. */
export function reuseAnswers(text) {
  return String(text ?? '').split(/\r?\n/).map(l => /^\s*[-*]\s+(?:(.+?)\s+)?`@?([^`]+)`\s*:\s*(use|extend|register|local)\b/i.exec(l))
    .filter(Boolean).map(m => {
      const file = posix(m[2].trim());
      return { name: m[1]?.trim() || path.posix.basename(file).replace(/\.\w+$/, ''), file, answer: m[3].toLowerCase() };
    });
}

// ---------- stories (component-page D3)

/** Every story file in the project. Unlike walk, folders named build, out or public deeper down are searched (stories sit
 *  next to their component); only node_modules, dot folders and the built page are skipped. */
function storyFiles(dir, rel = '', out = []) {
  let entries;
  try { entries = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'storybook-static' && !e.name.startsWith('.')) storyFiles(dir, r, out); }
    else if (STORY_FILE.test(e.name)) out.push(r);
  }
  return out;
}

const STORY_FILE = /\.stories\.(tsx|jsx|ts|js|mdx)$/;
const ASKS = /designSection\(\s*(['"`])((?:(?!\1).)+)\1\s*\)/g;
const norm = s => s.trim().toLowerCase();

/** DESIGN.md Components entries matched with story files by the section each story asks for (designSection('<name>')).
 *  missing: entries naming a file with no story. unknown: stories asking for a section DESIGN.md doesn't have. */
export function stories({ dir }) {
  const c = check({ dir, run: () => ({ stdout: '{}' }) });
  let present = false;
  try { present = fs.readdirSync(path.join(dir, '.storybook')).some(f => /^main\.[cm]?[jt]sx?$/.test(f)); } catch { /* no .storybook */ }
  const files = storyFiles(dir);
  const asks = files.flatMap(f => [...(read(path.join(dir, f)) ?? '').matchAll(ASKS)].map(m => ({ file: f, name: m[2] })));
  const entries = c.entries.map(e => ({ heading: e.heading, refs: e.refs, stories: [...new Set(asks.filter(a => norm(a.name) === norm(e.heading)).map(a => a.file))] }));
  const known = new Set(c.entries.map(e => norm(e.heading)));
  return {
    present,
    designMd: c.exists,
    entries,
    missing: entries.filter(e => e.refs.length && !e.stories.length).map(e => e.heading),
    unknown: asks.filter(a => !known.has(norm(a.name))),
  };
}

// ---------- page files (component-page D2, D4)

export const PAGE_FILES = ['design-md.ts', 'design-md-section.ts', 'font-check.stories.tsx', 'server-action-stubs.ts'];
/** The page helpers kit 2.6.0 copied, by the SHA-256 of their text with LF line endings. An unedited one is replaced
 *  (or, for raw.d.ts, which the page no longer needs and which clashes with Vite's types, removed): it can't read a
 *  compacted DESIGN.md. An edited one is kept and named (impeccable-design-md, verify C1). */
export const KIT_260_PAGE = {
  'design-md.ts': 'd76b38d316da71fd7537826a608ac6da882dfe78bc92c294d1d127e6a9baedd2',
  'design-md-section.ts': '13e007aa2cf43938d634eccc887bf614f4ea475afc9704b2b853606ecca7bdbe',
  'raw.d.ts': 'bddfddffa30679956aa695ca58c6b3e6dbd2add3339238b1020416e3f43f162a',
};
const lfHash = text => crypto.createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');
const PAGE_TEMPLATES = fileURLToPath(new URL('../templates/storybook/', import.meta.url));
/** Letters and digits in any script, spaces, dots and hyphens: nothing that can leave the quoted string in the template. */
const SAFE_FONT = /^[\p{L}\p{N} ._-]+$/u;

/** Copy the kit's Storybook files into the project's .storybook/: the DESIGN.md helper, its type declaration, the
 *  server action stubs and the font check, with the app's text and heading fonts filled in. Every file is copied even
 *  when a font is missing or refused: the font check then keeps '__APP_FONT__' for the user to fill in (fontRefused).
 *  A file that's already there is kept as it is. */
export function pageFiles({ dir, font, headingFont }) {
  const ok = v => { const s = String(v ?? '').trim(); return s && SAFE_FONT.test(s) ? s : null; };
  const text = ok(font), heading = ok(headingFont) ?? (headingFont ? null : text);
  const fontRefused = text === null || heading === null;
  const out = path.join(dir, '.storybook');
  fs.mkdirSync(out, { recursive: true });
  const written = [], kept = [], updated = [], removed = [], edited = [];
  const old = rel => { const t = read(path.join(out, rel)); return t === null ? null : lfHash(t) === KIT_260_PAGE[rel]; };
  if (old('raw.d.ts')) { fs.rmSync(path.join(out, 'raw.d.ts')); removed.push('.storybook/raw.d.ts'); }
  for (const f of PAGE_FILES) {
    const to = path.join(out, f);
    const current = read(path.join(PAGE_TEMPLATES, f));
    if (fs.existsSync(to)) {
      const was = KIT_260_PAGE[f] ? old(f) : false;
      if (was) { fs.writeFileSync(to, current); updated.push(`.storybook/${f}`); continue; }
      kept.push(`.storybook/${f}`);
      // A 2.6.0 helper that was edited: it differs from the kit's current file and still can't read a compacted DESIGN.md.
      if (KIT_260_PAGE[f] && lfHash(read(to)) !== lfHash(current) && !/design-full\.md|fullText/.test(read(to))) edited.push(`.storybook/${f}`);
      continue;
    }
    let body = current;
    if (f === 'font-check.stories.tsx') body = body.replace("{ text: '__APP_FONT__', heading: '__APP_FONT__' }", () => `{ text: '${text ?? '__APP_FONT__'}', heading: '${heading ?? '__APP_FONT__'}' }`);
    fs.writeFileSync(to, body);
    written.push(`.storybook/${f}`);
  }
  return { written, kept, updated, removed, edited, fontRefused };
}

// ---------- story report (component-page trial: accessibility warnings never reach the terminal)

/** Failed story tests and accessibility warnings by story, from Vitest's `--reporter=json` output. Storybook's a11y
 *  addon puts its axe results under each test's meta.reports, and with a11y.test 'todo' nothing about them is printed. */
export function storyReport({ file }) {
  const text = read(path.resolve(file));
  if (text === null) throw new Error(`can't read ${file}: run the story tests with --reporter=json --outputFile=<file> first`);
  let json;
  try { json = JSON.parse(text); } catch { throw new Error(`${file} isn't JSON from vitest --reporter=json`); }
  const all = (json.testResults ?? []).flatMap(f => (f.assertionResults ?? []).map(a => ({ ...a, story: a.meta?.storyId ?? `${posix(f.name ?? '')} > ${a.title}` })));
  const failed = all.filter(a => a.status === 'failed').map(a => ({ story: a.story, message: String(a.failureMessages?.[0] ?? '').split('\n')[0].trim() }));
  const warnings = all.flatMap(a => (a.meta?.reports ?? []).filter(r => r.type === 'a11y').flatMap(r => (r.result?.violations ?? [])
    .map(v => {
      const n = v.nodes?.[0];
      const detail = String(n?.failureSummary ?? '').split('\n').map(l => l.trim()).find(l => l && !/^Fix (any|all)/.test(l)) ?? '';
      return { story: a.story, rule: v.id, impact: v.impact ?? null, help: v.help ?? '', where: (n?.target ?? []).join(' '), detail, elements: v.nodes?.length ?? 0 };
    })));
  return { tests: all.length, failed, warnings };
}

// ---------- registered (component-page D6)

/** Each exported component in the given files (route files left out): registered (a DESIGN.md entry names its file), local
 *  (a Local on purpose line or a local answer at ready names it) or new. pending: register answers from ready whose file no
 *  entry names yet. toRecord: local answers from ready not yet in DESIGN.md's Local on purpose section. */
export function registered({ dir, change, files }) {
  const c = check({ dir, run: () => ({ stdout: '{}' }) });
  const local = c.local.flatMap(l => l.files);
  let answers = [];
  if (change) { const s = reuseState({ dir, change }); if (s.section && !s.declined) answers = reuseAnswers(s.text); }
  const named = f => c.entries.find(e => e.refs.some(r => sameFile(f, r)));
  const isLocal = f => local.some(x => sameFile(f, x)) || answers.some(a => a.answer === 'local' && sameFile(f, a.file));
  // Route files (page, layout...) are the framework's, never library components.
  const comps = (files ?? []).map(posix).filter(f => !TEST.test(f) && !ROUTE_FILE.test(f) && COMPONENT_FILE.test(f) && fs.existsSync(path.join(dir, f)))
    .flatMap(f => componentsIn(f, read(path.join(dir, f)) ?? '')).map(k => {
      const e = named(k.file);
      return { name: k.name, file: k.file, state: e ? 'registered' : isLocal(k.file) ? 'local' : 'new', entry: e?.heading ?? null };
    });
  const pending = answers.filter(a => a.answer === 'register' && !named(a.file)).map(a => ({ name: a.name, file: a.file }));
  // Local answers from ready that DESIGN.md doesn't keep yet: verify writes them to Local on purpose, so they outlive the change.
  const toRecord = answers.filter(a => a.answer === 'local' && !local.some(x => sameFile(a.file, x))).map(a => ({ name: a.name, file: a.file }));
  return { components: comps, pending, toRecord };
}

// ---------- lookup (D1)

const SAFE_TERM = /^[\w .\/@#-]+$/;

export function launcher(dir, platform = process.platform) {
  const base = path.join(dir, '.claude', 'skills', 'impeccable', 'scripts');
  const f = path.join(base, platform === 'win32' ? 'impeccable.cmd' : 'impeccable');
  return fs.existsSync(f) ? f : null;
}

/** Impeccable's design-lookup for one term, passed through without parsing (its format may change). */
export function lookup({ dir, term, run = spawnSync, platform = process.platform }) {
  if (!term || !String(term).trim()) throw new Error('--term is required');
  // A .cmd file only runs through the shell on Windows, so the term must be plain: no shell characters can get in.
  if (!SAFE_TERM.test(String(term))) throw new Error('--term may only hold letters, digits, spaces and . / @ # -');
  const l = launcher(dir, platform);
  if (!l) throw new Error(`Impeccable isn't installed in this project. Install it with: ${IMPECCABLE_INSTALL}`);
  const r = platform === 'win32'
    ? run(`"${l}" design-lookup "${String(term)}"`, { cwd: dir, encoding: 'utf8', shell: true })
    : run(l, ['design-lookup', String(term)], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0 && !r.stdout) throw new Error(`design-lookup failed: ${(r.stderr || '').trim() || `exit ${r.status}`}`);
  return { term: String(term), output: String(r.stdout ?? '').trim() };
}

// ---------- planned merges (reuse first must not recommend a component that is due to merge)

const PATH_IN_TEXT = /[\w@./-]+\.(?:tsx|jsx|ts|js|vue|svelte)\b/g;

const openMerges = dir => readLooseEnds(dir).items
  .filter(i => i.state === 'open' && i.tags.includes('design-system'))
  .map(i => ({ id: i.id, text: i.text, files: [...new Set((i.text.match(PATH_IN_TEXT) ?? []).map(f => f.replace(/^@(?!\/)/, '')))] }));

/** The files of each open planned merge, for the shortlist (a project without loose ends has none). */
function plannedMerges(dir) {
  try { return openMerges(dir).map(m => m.files); } catch { return []; }
}

/** Open design-system loose ends (planned merges) that name one of the given files. Each comes with the files it names. */
export function merges({ dir, files }) {
  const want = (files ?? []).map(String).filter(Boolean);
  if (!want.length) throw new Error('--files is required');
  return openMerges(dir).filter(i => i.files.some(f => want.some(w => sameFile(w, f) || sameFile(f, w))));
}

// ---------- the Storybook install (shortlist-and-storybook-pin D2)

const LOCKFILES = [['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lock', 'bun'], ['bun.lockb', 'bun']];
const REGISTRY = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'toolkit.json');

/** The project's package manager: package.json's packageManager field, else the first lockfile found from dir up to the
 *  git root, so an app inside a workspace gets the workspace's one. npm when there's neither. */
export function packageManager(dir) {
  let pkg = null;
  try { pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); } catch { /* no or unreadable package.json */ }
  const named = /^(npm|pnpm|yarn|bun)@/.exec(pkg?.packageManager ?? '')?.[1];
  if (named) return named;
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    const hit = [...LOCKFILES, ['package-lock.json', 'npm']].find(([f]) => fs.existsSync(path.join(d, f)));
    if (hit) return hit[1];
    if (fs.existsSync(path.join(d, '.git')) || path.dirname(d) === d) return 'npm';
  }
}

/** The component page's install command: the Storybook version the kit tested (reviewed_version), or latest when none is
 *  on record, with the project's package manager from its lockfile. create-storybook pins storybook to its own version. */
export function storybookInstall({ dir, registry = null }) {
  const reg = registry ?? JSON.parse(fs.readFileSync(REGISTRY, 'utf8'));
  const version = reg.tools?.find(t => t.name === 'storybook')?.reviewed_version ?? null;
  const pm = packageManager(dir);
  const command = `npm create storybook@${version ?? 'latest'} -- --yes --type nextjs --features docs test a11y ai --package-manager ${pm} --no-dev`;
  return { command, version, tested: !!version, pm };
}

// ---------- CLI

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const dir = path.resolve(opt('--dir') ?? '.');
  const json = args.includes('--json');
  const change = opt('--change');
  const say = (obj, text) => console.log(json ? JSON.stringify(obj, null, 2) : text);
  const whereLine = x => x.compacted ? [`DESIGN.md compacted: full text in ${FULL_DESIGN}`] : x.missingFull ? [`DESIGN.md is Impeccable's map, but ${x.missingFull} is missing: reading the map only`] : [];
  try {
    const cmd = args[0];
    if (cmd === 'status') {
      const s = status({ dir });
      say(s, [`web-ui: ${s.webUi ? 'yes' : 'no'} (${s.why})`, `impeccable: ${s.impeccable ? 'installed' : `not installed. Install: ${s.install}`}`,
        `DESIGN.md: ${s.designMd ? `${s.entries} component entries, ${s.noFile} without a file` : 'none'}`, ...whereLine(s), `usable for reuse first: ${s.usable ? 'yes' : 'no'}`].join('\n'));
    } else if (cmd === 'components') {
      const l = components({ dir });
      say(l, l.map(c => `${c.name}  ${c.file}  props: ${c.props.join(', ') || '-'}${c.arrowKeys ? '  (own arrow keys)' : ''}`).join('\n') || 'no components found');
    } else if (cmd === 'shortlist') {
      const s = shortlist({ dir, files: opt('--files')?.split(',').map(x => x.trim()).filter(Boolean) ?? null });
      say(s, s.groups.length
        ? `${s.groups.length} candidate group(s) from ${s.components} components, strongest first\n` + s.groups.map((g, i) => `${i + 1}. ${g.why}\n${g.members.map(m => `   ${m.name}  ${m.file}`).join('\n')}`).join('\n')
        : `no near-copies found in ${s.components} components`);
    } else if (cmd === 'check') {
      const c = check({ dir });
      say(c, !c.exists ? 'no DESIGN.md' : [
        ...whereLine(c),
        `${c.entries.length} component entries, ${c.words} words`,
        c.noFile.length ? `no file named: ${c.noFile.join(', ')}` : 'every entry names a file',
        c.long.length ? `over ${MAX_ENTRY_LINES} lines: ${c.long.map(l => `${l.heading} (${l.lines})`).join(', ')}` : `no entry over ${MAX_ENTRY_LINES} lines`,
        c.stale.length ? `stale: ${c.stale.map(s => `${s.entry ?? '?'}: ${s.ref}`).join(', ')}` : 'no stale references',
        `kept apart: ${c.kept.length} line(s)`,
        c.linter ? (c.linter.ran ? `linter: ran, ${c.linter.ignored} warning(s) ignored${c.linter.findings.length ? `, errors: ${c.linter.findings.map(f => f.message).join(' | ')}` : ''}` : `linter: ${c.linter.why}`) : 'linter: not installed (own check used)',
      ].join('\n'));
    } else if (cmd === 'reuse') {
      const f = opt('--text-file');
      const r = reuse({ dir, change, declined: args.includes('--declined'), text: f ? read(path.resolve(f)) : null });
      say(r, `${r.declined ? 'first run declined, written' : 'Reuse section written'} to ${r.file}`);
    } else if (cmd === 'stories') {
      const s = stories({ dir });
      say(s, [
        s.present ? 'component page: present' : 'no component page (.storybook/main.* not found)',
        ...(!s.designMd ? ['no DESIGN.md'] : [

        s.missing.length ? `no story: ${s.missing.join(', ')}` : 'every entry with a file has a story',
        s.unknown.length ? `no DESIGN.md entry (removed or renamed): ${s.unknown.map(u => `${u.file} (${u.name})`).join(', ')}` : 'every story has its DESIGN.md entry',
        ]),
      ].join('\n'));
    } else if (cmd === 'storybook-install') {
      const r = storybookInstall({ dir });
      say(r, [r.command, ...(r.tested ? [] : ["The kit hasn't tested a Storybook version (no reviewed_version in the registry), so this installs the latest."])].join('\n'));
    } else if (cmd === 'page-files') {
      const r = pageFiles({ dir, font: opt('--font'), headingFont: opt('--heading-font') });
      say(r, [...r.written.map(f => `written: ${f}`), ...r.updated.map(f => `updated (the kit's 2.6.0 file): ${f}`),
        ...r.removed.map(f => `removed (the kit's 2.6.0 file, no longer needed): ${f}`), ...r.kept.map(f => `kept (already there): ${f}`),
        ...r.edited.map(f => `edited, can't read a compacted DESIGN.md: ${f}`),
        ...(r.fontRefused ? ["font: not filled in (missing, or a name with characters other than letters, digits, spaces, . _ -). Put it in APP_FONTS in .storybook/font-check.stories.tsx"] : [])].join('\n'));
    } else if (cmd === 'story-report') {
      const r = storyReport({ file: opt('--file') ?? '' });
      say(r, [`${r.tests} story tests, ${r.failed.length} failed, ${r.warnings.length} accessibility warning${r.warnings.length === 1 ? '' : 's'}`,
        ...r.failed.map(f => `failed: ${f.story}: ${f.message}`),
        ...r.warnings.map(w => `warning: ${w.story}: ${w.rule}${w.impact ? ` (${w.impact})` : ''}, ${w.help}${w.where ? `\n   at ${w.where}${w.elements > 1 ? ` (${w.elements} elements)` : ''}${w.detail ? `: ${w.detail}` : ''}` : ''}`)].join('\n'));
    } else if (cmd === 'registered') {
      const r = registered({ dir, change, files: opt('--files')?.split(',').map(x => x.trim()).filter(Boolean) ?? [] });
      say(r, [
        ...(r.components.length ? r.components.map(k => `${k.name}  ${k.file}  ${k.state}${k.entry ? ` (${k.entry})` : ''}`) : ['no components in those files']),
        ...(r.pending.length ? [`confirmed at ready, not registered yet: ${r.pending.map(p => `${p.name} (${p.file})`).join(', ')}`] : []),
        ...(r.toRecord.length ? [`local at ready, to record in DESIGN.md: ${r.toRecord.map(p => `${p.name} (${p.file})`).join(', ')}`] : []),
      ].join('\n'));
    } else if (cmd === 'reuse-state') {
      const r = reuseState({ dir, change });
      say(r, r.noDesign ? 'no design.md yet, so no Reuse section' : !r.section ? 'no Reuse section' : r.declined ? 'first run declined for this change' : `Reuse section:\n${r.text}`);
    } else if (cmd === 'merges') {
      const l = merges({ dir, files: opt('--files')?.split(',').map(x => x.trim()).filter(Boolean) });
      say(l, l.length ? l.map(i => `${i.id}  ${i.text}`).join('\n') : 'no planned merges for these files');
    } else if (cmd === 'lookup') {
      const r = lookup({ dir, term: opt('--term') });
      say(r, r.output || `nothing found for "${r.term}"`);
    } else throw new Error('usage: design-system.mjs <status|components|shortlist|check|reuse|reuse-state|merges|lookup|stories|page-files|storybook-install|story-report|registered> --dir <project> [--files a,b] [--change <name>] [--text-file <f> | --declined] [--term <t>] [--json]');
  } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 1; }
}
