// /kit:loose-ends helper (loose-ends design D1-D11; spec: loose-ends). The only writer of loose ends: things left
// behind while building that have no other owner. One file per item in <knowledge>/loose-ends/ (several-people D1), so
// two people adding or closing items on their own branches never touch the same file. A new item's file is named by
// date and a random part, never by its ID. The old single <knowledge>/loose-ends.md is read too and never written
// again: a change to one of its items goes to loose-ends/<ID>.md, which readers use in place of the old row.
// Importance and blockers, never rank or time. Zero dependencies.
// Usage: node loose-ends.mjs <command> [--dir <project>] [--json] [options]
//   add       --text <t> --kind <k> --origin <o> [--tags a,b] [--source <s>] [--blocks <target>]
//             [--important --by user|agent [--reason <r>]]
//   add       --batch <file.json>          (an array of the same fields; all or nothing)
//   important --id L1 (--on [--by user|agent] [--reason <r>] | --off)
//   block     --id L1 (--target <milestone|change|L#> | --clear)
//   seen      --id L1
//   kind      --id L1 --to <kind> --reason <r>
//   done      --id L1 --reason <r>
//   drop      --id L1 --reason <r>
//   renumber  --id L1 [--file <path>]      (a duplicate ID after a merge: the later item gets the next free ID)
//   list | analysis
// Exit codes: 0 ok, 1 error.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { knowledgeDir, parseFrontmatter, today } from './knowledge.mjs';

export const KINDS = ['check', 'friction', 'debt', 'idea', 'cleanup', 'accepted'];
export const ORIGINS = ['chat', 'build', 'review', 'verify', 'note'];
export const GROUPS = [
  { name: 'must look at', kinds: ['check', 'friction'] },
  { name: 'will do anyway', kinds: ['debt'] },
  { name: 'might do', kinds: ['idea', 'cleanup'] },
  { name: 'nothing to do', kinds: ['accepted'] },
];
const DATA = /<!-- kit-loose-ends-data (\{[\s\S]*?\}) -->/;
const ITEM = /<!-- kit-loose-end (\{[\s\S]*?\}) -->/;
const MOVED = /^L\d+\.md$/;
const FILE = Symbol('file');
const OLD = Symbol('old');
const ID = /^L\d+$/;
const esc = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

/** The old single file (kit 2.6 and before): read, never written. */
export const fileOf = dir => path.join(knowledgeDir(path.resolve(dir)), 'loose-ends.md');
export const folderOf = dir => path.join(knowledgeDir(path.resolve(dir)), 'loose-ends');
/** The file an item was read from or written to (absolute), or null for a new one. */
export const itemFile = it => it?.[FILE] ?? null;
const setFile = (it, f) => Object.defineProperty(it, FILE, { value: f, writable: true, configurable: true, enumerable: false });
/** An item from the old loose-ends.md, or the <ID>.md that replaces its row: always the earlier one in a clash. */
const setOld = it => Object.defineProperty(it, OLD, { value: true, configurable: true, enumerable: false });
const isOld = it => Boolean(it?.[OLD]);
const num = id => Number(String(id).slice(1)) || 0;

// ---------- read (spec "Loose ends file") ----------

/** { exists, items }: the old file's items plus every file in the folder. An unreadable file throws (it must never
 *  be replaced by an empty one). The next ID is the highest across both, plus one (several-people D1). */
export function readLooseEnds(dir) {
  const file = fileOf(dir), folder = folderOf(dir);
  const items = [];
  let next = 1, legacy = false;
  if (fs.existsSync(file)) {
    const m = DATA.exec(fs.readFileSync(file, 'utf8'));
    let state = null;
    try { state = m ? JSON.parse(m[1]) : null; } catch { /* below */ }
    if (!state || !Array.isArray(state.items)) throw new Error(`${path.basename(path.dirname(file))}/loose-ends.md exists but its data can't be read (merge conflict or hand edit?): fix it from git, then re-run`);
    for (const it of state.items) items.push(setOld(setFile(it, file)));
    next = Number(state.next) || 1;
    legacy = true;
  }
  let names = [];
  try { names = fs.readdirSync(folder).filter(n => n.endsWith('.md')).sort(); } catch (e) {
    // Only a missing folder means "none": anything else must never look empty.
    if (e.code !== 'ENOENT') throw new Error(`${path.basename(path.dirname(folder))}/loose-ends can't be read (${e.code}): it must be a folder of loose ends`);
  }
  for (const n of names) {
    const f = path.join(folder, n);
    let it = null;
    try { const m = ITEM.exec(fs.readFileSync(f, 'utf8')); it = m ? JSON.parse(m[1]) : null; } catch { /* below */ }
    if (!it || !ID.test(String(it.id ?? ''))) throw new Error(`loose-ends/${n} can't be read (merge conflict or hand edit?): fix it from git, then re-run`);
    setFile(it, f);
    // <ID>.md is a changed old item: it takes the old row's place (spec "Old loose ends file kept").
    const old = MOVED.test(n) ? items.findIndex(i => itemFile(i) === file && `${i.id}.md` === n) : -1;
    if (old === -1) items.push(it); else items[old] = setOld(it);
  }
  items.sort((a, b) => num(a.id) - num(b.id) || String(itemFile(a)).localeCompare(String(itemFile(b))));
  for (const it of items) next = Math.max(next, num(it.id) + 1);
  const state = { next, items };
  return { exists: legacy || names.length > 0, file, folder, legacy, state, items };
}

export const isOpen = i => i.state === 'open';

/** Counts for other readers (status, next, roadmap report). Accepted items aren't "left to do". */
export function looseSummary(dir) {
  let r;
  try { r = readLooseEnds(dir); } catch (e) { return { exists: true, unreadable: true, error: e.message, open: 0, toDo: 0, important: 0 }; }
  const open = r.items.filter(isOpen);
  return { exists: r.exists, open: open.length, toDo: open.filter(i => i.kind !== 'accepted').length, important: open.filter(i => i.important).length };
}

// ---------- write ----------

/** One item's file: a heading to read, then the item as data. "-->" inside the JSON would end the comment early. */
export function renderItem(it) {
  return `# ${it.id} ${esc(it.text)}\n\n<!-- kit-loose-end ${JSON.stringify({ ...it }).replace(/-->/g, '--\\u003e')} -->\n`;
}

// Temp file then rename: a write cut off halfway never leaves unreadable data behind (verify C4).
function writeAtomic(file, text) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

function newName(folder, date) {
  for (;;) {
    const f = path.join(folder, `${date}-${crypto.randomBytes(3).toString('hex')}.md`);
    if (!fs.existsSync(f)) return f;
  }
}

/** Writes the changed items only, each to its own file. The old loose-ends.md is never written: a changed old item
 *  goes to <ID>.md (spec "Old loose ends file kept"), a new one to a date-named file. */
function save(r, changed) {
  fs.mkdirSync(r.folder, { recursive: true });
  for (const it of changed) {
    if (!itemFile(it)) setFile(it, newName(r.folder, it.added ?? today()));
    else if (itemFile(it) === r.file) setFile(it, path.join(r.folder, `${it.id}.md`));
    writeAtomic(itemFile(it), renderItem(it));
  }
}

function find(state, id) {
  const same = state.items.filter(i => i.id === id);
  if (!same.length) throw new Error(`no loose end "${id}"`);
  if (same.length > 1) throw new Error(`${id} is held by two items (after a merge): renumber it first (loose-ends.mjs renumber --id ${id})`);
  return same[0];
}
const needOpen = it => { if (!isOpen(it)) throw new Error(`${it.id} is ${it.state}`); };
const needReason = r => { if (!r || !String(r).trim()) throw new Error('--reason is required'); return String(r).trim(); };

/** Milestones (with their status), changes (active or archived) and loose ends a `blocks` value can name (design D3). */
export function targets(dir, items = []) {
  dir = path.resolve(dir);
  const milestones = new Map();
  const rdir = path.join(knowledgeDir(dir), 'roadmaps');
  for (const folder of ['milestones', 'done']) {
    let names = [];
    try { names = fs.readdirSync(path.join(rdir, folder)).filter(n => n.endsWith('.md')); } catch { /* none */ }
    for (const n of names) {
      const fm = parseFrontmatter(fs.readFileSync(path.join(rdir, folder, n), 'utf8'));
      if (fm.ok && fm.data.id) milestones.set(String(fm.data.id), { status: fm.data.status ?? null, file: `roadmaps/${folder}/${n}` });
    }
  }
  const dirs = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };
  const changesRoot = path.join(dir, 'openspec', 'changes');
  const active = new Set(dirs(changesRoot).filter(n => n !== 'archive'));
  const archived = new Set(dirs(path.join(changesRoot, 'archive')).map(n => n.replace(/^\d{4}-\d{2}-\d{2}-/, '')));
  const loose = new Map(items.map(i => [i.id, i]));
  return { milestones, active, archived, loose };
}

function checkTarget(dir, state, target, self = null) {
  const t = String(target ?? '').trim();
  if (!t) throw new Error('--target is required (a milestone ID, a change name or a loose end ID)');
  if (t === self) throw new Error(`${self} can't block itself`);
  const k = targets(dir, state.items);
  // Only open work can be blocked; finished targets would show as a mismatch at once (verify C1).
  const m = k.milestones.get(t), l = k.loose.get(t);
  if (m && ['done', 'dropped'].includes(m.status)) throw new Error(`block target "${t}" is ${m.status}: only open work can be blocked`);
  if (!m && !k.active.has(t) && k.archived.has(t)) throw new Error(`block target "${t}" is archived: only open work can be blocked`);
  if (l && !isOpen(l)) throw new Error(`block target "${t}" is ${l.state}: only open work can be blocked`);
  if (m || k.active.has(t) || l) return t;
  throw new Error(`block target "${t}" not found: no milestone, change or loose end has that name`);
}

function newItem(dir, state, o) {
  const text = String(o.text ?? '').trim();
  if (!text) throw new Error('--text is required');
  if (!KINDS.includes(o.kind)) throw new Error(`--kind must be one of: ${KINDS.join(', ')}`);
  if (!ORIGINS.includes(o.origin)) throw new Error(`--origin must be one of: ${ORIGINS.join(', ')}`);
  const tags = (Array.isArray(o.tags) ? o.tags : String(o.tags ?? '').split(',')).map(s => String(s).trim()).filter(Boolean);
  const item = {
    id: `L${state.next}`, text, kind: o.kind, origin: o.origin, tags, important: null, blocks: null,
    source: String(o.source ?? '').trim() || o.origin, added: o.date ?? today(), seen: [o.date ?? today()], state: 'open', closed: null, history: [],
  };
  if (o.blocks) item.blocks = checkTarget(dir, state, o.blocks);
  if (o.important) {
    if (item.kind === 'accepted') throw new Error("an accepted item can't be important: change its kind first");
    item.important = { by: o.by === 'agent' ? 'agent' : 'user', reason: o.reason ? String(o.reason).trim() : null, date: item.added };
  }
  state.next += 1;
  state.items.push(item);
  return item;
}

/** One item, or a batch where every item must be valid before anything is written (spec "One batch at the end of a step"). */
export function add(dir, o) {
  const r = readLooseEnds(dir);
  const list = o.batch ? JSON.parse(fs.readFileSync(o.batch, 'utf8')) : [o];
  if (!Array.isArray(list) || !list.length) throw new Error('--batch must be a JSON array with at least one item');
  const added = list.map((x, n) => { try { return newItem(dir, r.state, x); } catch (e) { throw new Error(list.length > 1 ? `item ${n + 1}: ${e.message}` : e.message); } });
  save(r, added);
  return { added };
}

function update(dir, id, fn) {
  const rd = readLooseEnds(dir);
  if (!ID.test(String(id ?? ''))) throw new Error('--id L<n> is required');
  const it = find(rd.state, id);
  const r = fn(it, rd.state);
  save(rd, [it]);
  return r ?? it;
}

// ---------- duplicate IDs after a merge (spec "Duplicate loose end ID after a merge") ----------

/** IDs held by more than one item, with each item's text and file (relative to the project). */
export function clashes(dir, items) {
  const by = new Map();
  for (const it of items) by.set(it.id, [...(by.get(it.id) ?? []), it]);
  const root = path.resolve(dir);
  return [...by].filter(([, xs]) => xs.length > 1).map(([id, xs]) => ({ id, items: xs.map(i => ({ text: i.text, file: path.relative(root, itemFile(i)).split(path.sep).join('/') })) }));
}

const git = (dir, args) => spawnSync('git', args, { cwd: path.resolve(dir), encoding: 'utf8' });

/** The main branch: main, else master, else the remote's default, else the current branch. */
export function mainRef(dir) {
  for (const ref of ['refs/heads/main', 'refs/heads/master', 'refs/remotes/origin/HEAD']) if (git(dir, ['rev-parse', '--verify', '--quiet', ref]).status === 0) return ref;
  return 'HEAD';
}

/** One form for a path from git and one from Node (drive letter case, 8.3 names, symlinked folders). */
function samePath(f) {
  let p = path.resolve(f);
  try { p = fs.realpathSync.native(p); } catch { /* not on disk: as given */ }
  return process.platform === 'win32' ? p.toLowerCase() : p;
}

/** Newest first along main's first-parent history: an item merged in from a branch shows up at the merge commit,
 *  so it counts as added later (several-people D3). An item not on main yet isn't listed. Null when git can't tell. */
function gitOrder(dir, files) {
  const r = git(dir, ['log', mainRef(dir), '--first-parent', '--diff-filter=A', '--name-only', '--format=', '--', ...files]);
  if (r.status !== 0) return null;
  const top = git(dir, ['rev-parse', '--show-toplevel']).stdout.trim();
  return r.stdout.split(/\r?\n/).filter(Boolean).map(n => samePath(path.resolve(top, n)));
}

/** The item added later: old items are the oldest, then main's git history (not on main yet is newest), then the
 *  added date, then the file name. */
function later(dir, same) {
  const order = gitOrder(dir, same.filter(i => !isOld(i)).map(itemFile)) ?? [];
  const rank = it => {
    if (isOld(it)) return -1;
    const at = order.indexOf(samePath(itemFile(it)));
    return at === -1 ? Infinity : order.length - at;
  };
  return [...same].sort((a, b) => rank(a) - rank(b) || String(a.added).localeCompare(String(b.added)) || itemFile(a).localeCompare(itemFile(b))).at(-1);
}

/** Gives the later of two items with one ID the next free ID and a `was` field, on the user's yes (the skill asks). */
export function renumber(dir, { id, file = null } = {}) {
  if (!ID.test(String(id ?? ''))) throw new Error('--id L<n> is required');
  const rd = readLooseEnds(dir);
  const same = rd.items.filter(i => i.id === id);
  if (same.length < 2) throw new Error(`only one item is ${id}: nothing to renumber`);
  let it;
  if (file) {
    const want = path.resolve(dir, file);
    it = same.find(i => path.resolve(itemFile(i)) === want || path.basename(itemFile(i)) === path.basename(file));
    if (!it) throw new Error(`no item ${id} in ${file}`);
  } else it = later(dir, same);
  if (same.every(isOld)) throw new Error(`${id}: both are old rows in loose-ends.md: fix the duplicate there from git (the kit never writes that file)`);
  if (isOld(it)) throw new Error(`${id} in ${path.basename(itemFile(it))} is an old item and keeps its ID: renumber the other one`);
  it.was = id;
  it.id = `L${rd.state.next}`;
  save(rd, [it]);
  return it;
}

export const important = (dir, { id, on, by = 'user', reason = null, date = today() }) => update(dir, id, it => {
  needOpen(it);
  if (on && it.kind === 'accepted') throw new Error("an accepted item can't be important: change its kind first");
  it.important = on ? { by: by === 'agent' ? 'agent' : 'user', reason: reason ? String(reason).trim() : null, date } : null;
});

export const block = (dir, { id, target = null, clear = false }) => update(dir, id, (it, state) => {
  needOpen(it);
  it.blocks = clear ? null : checkTarget(dir, state, target, it.id);
});

export const seen = (dir, { id, date = today() }) => update(dir, id, it => { needOpen(it); it.seen.push(date); });

export const changeKind = (dir, { id, to, reason, date = today() }) => update(dir, id, it => {
  needOpen(it);
  if (!KINDS.includes(to)) throw new Error(`--to must be one of: ${KINDS.join(', ')}`);
  const why = needReason(reason);
  if (to === 'accepted' && it.important) throw new Error("an important item can't become accepted: remove the important mark first");
  it.history.push({ date, what: `kind ${it.kind} -> ${to}`, reason: why });
  it.kind = to;
});

const close = st => (dir, { id, reason, date = today() }) => update(dir, id, it => { needOpen(it); it.state = st; it.closed = { date, reason: needReason(reason) }; });
export const done = close('done');
export const drop = close('dropped');

// ---------- views (spec "List and analysis") ----------

/** Open items by group, important first; seen counts and blockers kept. */
export function list(dir) {
  const r = readLooseEnds(dir);
  const open = r.items.filter(isOpen);
  return {
    exists: r.exists,
    clashes: clashes(dir, r.items),
    groups: GROUPS.map(g => ({ name: g.name, items: open.filter(i => g.kinds.includes(i.kind)).sort((a, b) => (b.important ? 1 : 0) - (a.important ? 1 : 0) || Number(a.id.slice(1)) - Number(b.id.slice(1))) })),
  };
}

export function analysis(dir) {
  const { items } = readLooseEnds(dir);
  const count = (xs, key) => xs.reduce((m, i) => { for (const v of [].concat(key(i))) m[v] = (m[v] ?? 0) + 1; return m; }, {});
  const open = items.filter(isOpen);
  return {
    total: items.length,
    byState: count(items, i => i.state),
    byKind: count(items, i => i.kind),
    byOrigin: count(items, i => i.origin),
    byTag: count(items, i => i.tags),
    importantShare: open.length ? Math.round((open.filter(i => i.important).length / open.length) * 100) : 0,
    seenAgain: items.filter(i => i.seen.length > 1).map(i => ({ id: i.id, text: i.text, seen: i.seen.length })),
  };
}

// ---------- CLI ----------

const line = i => `  ${i.important ? '!' : ' '} ${i.id} [${i.kind}] ${i.text}${i.was ? `  (was ${i.was})` : ''}${i.blocks ? `  (blocks ${i.blocks})` : ''}${i.seen.length > 1 ? `  (seen ${i.seen.length}x)` : ''}  ${i.source}`;

function format(cmd, r) {
  if (cmd === 'list') {
    if (!r.exists) return 'No loose ends yet. Add them with /kit:loose-ends.';
    const out = r.clashes.map(c => `${c.id} is held by ${c.items.length} items after a merge: ${c.items.map(i => `"${i.text}" (${i.file})`).join(', ')}. Renumber the later one: loose-ends.mjs renumber --id ${c.id}`);
    for (const g of r.groups) if (g.items.length) out.push(`${g.name} (${g.items.length})`, ...g.items.map(line));
    return out.length ? out.join('\n') : 'No open loose ends.';
  }
  if (cmd === 'analysis') {
    const kv = o => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ') || '-';
    return [`${r.total} loose ends`, `  state:  ${kv(r.byState)}`, `  kind:   ${kv(r.byKind)}`, `  origin: ${kv(r.byOrigin)}`, `  tags:   ${kv(r.byTag)}`,
      `  important: ${r.importantShare}% of open`, ...(r.seenAgain.length ? [`  seen again: ${r.seenAgain.map(s => `${s.id} (${s.seen}x)`).join(', ')}`] : [])].join('\n');
  }
  if (cmd === 'renumber') return `renumbered ${r.was} -> ${r.id}: ${r.text}`;
  if (cmd === 'add') return r.added.map(i => `added ${i.id} [${i.kind}] ${i.text}${i.important ? ' (important)' : ''}`).join('\n');
  return `${r.id} [${r.kind}] ${r.state}${r.important ? ', important' : ''}${r.blocks ? `, blocks ${r.blocks}` : ''}, seen ${r.seen.length}x`;
}

function parseArgs(argv) {
  const flags = ['--json', '--important', '--on', '--off', '--clear'];
  const o = { cmd: argv[0], dir: process.cwd() };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (flags.includes(a)) o[a.slice(2)] = true;
    else if (a.startsWith('--')) o[a.slice(2)] = argv[++i];
    else throw new Error(`unexpected argument ${a}`);
  }
  return o;
}

export function run(o) {
  const d = o.dir;
  switch (o.cmd) {
    case 'add': return add(d, o);
    case 'important':
      if (!o.on && !o.off) throw new Error('important needs --on or --off');
      return important(d, { id: o.id, on: Boolean(o.on), by: o.by, reason: o.reason });
    case 'block': return block(d, { id: o.id, target: o.target, clear: Boolean(o.clear) });
    case 'seen': return seen(d, { id: o.id });
    case 'kind': return changeKind(d, { id: o.id, to: o.to, reason: o.reason });
    case 'done': return done(d, { id: o.id, reason: o.reason });
    case 'drop': return drop(d, { id: o.id, reason: o.reason });
    case 'renumber': return renumber(d, { id: o.id, file: o.file });
    case 'list': return list(d);
    case 'analysis': return analysis(d);
    default: throw new Error(`unknown command "${o.cmd ?? ''}" (add, important, block, seen, kind, done, drop, renumber, list, analysis)`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const o = parseArgs(process.argv.slice(2));
    const r = run(o);
    console.log(o.json ? JSON.stringify(r, null, 2) : format(o.cmd, r));
  } catch (e) {
    console.error(`error: ${e.message}`);
    process.exitCode = 1;
  }
}
