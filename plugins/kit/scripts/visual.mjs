// /kit:visual-check and the keep step in /kit:close: the files side (visual-check design D1, D3, D4, D6, D7, D9; spec: visual-check).
// The skill drives the app and looks at the pictures. This script decides whether to offer the check, builds the local
// results page from the manifest the skill writes, and keeps up to 3 final pictures with an archived change. Zero dependencies.
// Usage: node visual.mjs <command> --dir <project> [--json]
//   offer --change <name>                       ask or no, with the reason (D3)
//   page --change <name>                        build visual/index.html from visual/manifest.json and print its path (D4)
//   list --change <name>                        the final pictures, the ones the manifest lists (D6)
//   recommend --change <name> --rec "a.jpg::why" [--rec ...]   Claude's pick of up to 3 to keep, shown on the rebuilt page
//   keep-mode --change <name> --mode claude|ask|none   what close does with the pictures, chosen at the end of the check
//   keep --change <name> --pick a.jpg,b.jpg    copy at most 3 final pictures into <change>/pictures/ (D6)
//   visibility                                  is the repository public? Unknown counts as public (D7)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findChange, repoVisibility } from './report.mjs';
import { webUi } from './project.mjs';

export const MAX_KEEP = 3;
export const MAX_RETAKES = 2;
/** What /kit:close does with the pictures, chosen once at the end of the check (trial on Acme): Claude picks, ask at close, or keep none. */
export const KEEP_MODES = ['claude', 'ask', 'none']; // D9: at most two fix-and-retake rounds per screen
const PICTURE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(jpe?g|png|webp)$/;
const read = f => { try { return fs.readFileSync(f, 'utf8').replace(/^﻿/, ''); } catch { return null; } };

// ---------- offer (D3)

// File names a plan can mention: a path or a bare name with one of these extensions.
const EXT = ['tsx', 'jsx', 'ts', 'js', 'mjs', 'cjs', 'vue', 'svelte', 'astro', 'css', 'scss', 'sass', 'less', 'html', 'md', 'json', 'yaml', 'yml', 'sql', 'prisma', 'toml', 'sh', 'ps1', 'py', 'txt'];
const FILE = new RegExp(`(?<![\\w./-])((?:[\\w@.-]+/)*[\\w@-][\\w@.-]*\\.(?:${EXT.join('|')}))(?![\\w-])`, 'g');
const UI_EXT = /\.(tsx|jsx|vue|svelte|astro|css|scss|sass|less|html)$/;
const NOT_UI_EXT = /\.(md|json|ya?ml|sql|prisma|toml|sh|ps1|py|txt|mjs|cjs)$/;
const UI_FOLDER = /(^|\/)(app|pages?|components?|routes|views|layouts?|styles|ui)\//;
const NOT_UI_FOLDER = /(^|\/)(api|server|db|database|migrations|scripts|supabase|\.github)\//;
const TEST_FOLDER = /(^|\/)(tests?|__tests__)\//;
const TEST = /\.(test|spec)\.\w+$/;
const SCREEN_WORDS = /\b(pages?|screens?|components?|layouts?|buttons?|forms?|modals?|dialogs?|menus?|sidebars?|headers?|footers?|tabs?|UI)\b/i;
const LIBRARIES = /^(Next|Node|Vue|Nuxt|React|Express|Three|Chart|D3|Ember|Backbone|Alpine|Solid|Svelte|Angular|Deno|Bun)\.js$/;

/** 'ui', 'not-ui' or 'unclear' for one file named in the plan. A helper that pages may use is unclear (spec: "Unclear whether
 *  it touches a screen"). So is a test: a plan that names only the tests of a page still changes that page (trial on Acme). */
export function classify(file) {
  const f = file.replace(/\\/g, '/');
  if (TEST.test(f) || TEST_FOLDER.test(f)) return 'unclear';
  if (NOT_UI_FOLDER.test(f)) return 'not-ui';
  if (UI_EXT.test(f) || UI_FOLDER.test(f)) return 'ui';
  if (NOT_UI_EXT.test(f)) return 'not-ui';
  return 'unclear';
}

/** The files a plan's text names, without repeats. */
export function namedFiles(text) {
  // Library names such as Next.js or Node.js aren't files.
  return [...new Set([...String(text ?? '').replace(/\\/g, '/').matchAll(FILE)].map(m => m[1]).filter(f => !/^\d/.test(f) && !LIBRARIES.test(f)))];
}

/** Ask about a visual check at the start of apply, or not (D3). { offer: 'ask'|'no', why, files }. */
export function offer({ dir, change }) {
  const c = findChange(dir, change);
  const w = webUi(dir);
  if (!w.webUi) return { offer: 'no', why: `not a web-ui project (${w.why})`, files: [] };
  // Docs (.md, .txt) say nothing about screens: a plan naming only those names no files.
  const files = namedFiles(['design.md', 'tasks.md'].map(f => read(path.join(c.path, f)) ?? '').join('\n')).filter(f => !/\.(md|txt)$/.test(f));
  if (!files.length) return { offer: 'ask', why: 'design.md and tasks.md name no files, so it is unclear whether a screen changes', files };
  const kinds = files.map(f => ({ f, k: classify(f) }));
  const ui = kinds.filter(x => x.k === 'ui').map(x => x.f);
  if (ui.length) return { offer: 'ask', why: `the plan names screen files: ${ui.slice(0, 5).join(', ')}${ui.length > 5 ? ` and ${ui.length - 5} more` : ''}`, files };
  const unclear = kinds.filter(x => x.k === 'unclear').map(x => x.f);
  if (unclear.length) return { offer: 'ask', why: `unclear whether a screen changes: the plan names helpers or tests that pages may use (${unclear.slice(0, 5).join(', ')})`, files };
  // A screen named only in words still counts (verify V3): ask rather than miss it.
  const words = SCREEN_WORDS.exec(['proposal.md', 'design.md', 'tasks.md'].map(f => read(path.join(c.path, f)) ?? '').join('\n'));
  if (words) return { offer: 'ask', why: `the plan names no screen files, but mentions "${words[0]}", so a screen may change`, files };
  return { offer: 'no', why: `the plan names no screen files (${files.slice(0, 5).join(', ')}${files.length > 5 ? ', ...' : ''})`, files };
}

// ---------- manifest and page (D4)

const visualDir = c => path.join(c.path, 'visual');

/**
 * The manifest the skill writes in visual/manifest.json:
 * { screens: [{ name, caption, desktop: "x.jpg", phone: "y.jpg" }], fixes: [".."], mismatches: [".."], stillWrong: [".."], taste: [".."],
 *   recommended: [{ file: "x.jpg", why: ".." }] }
 * desktop and phone are the final pictures (after any fix). recommended is written by `recommend` at close (at most 3, final
 * pictures only). Checked here, so the page and keep never trust a bad name.
 */
/**
 * What the check starts from (verify X4, scenarios "Asked for directly" and "App can't run"): which change gets the
 * pictures, and whether the app can run. Named change > the only active one > several active: ask > none active: the
 * change archived last, said in one line. The app runs when package.json has a dev script.
 */
export function start({ dir, change }) {
  const root = path.join(dir, 'openspec', 'changes');
  const subdirs = p => { try { return fs.readdirSync(p, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch { return []; } };
  let target;
  if (change) target = { change: findChange(dir, change).change, why: 'named' };
  else {
    const active = subdirs(root).filter(n => n !== 'archive').sort();
    if (active.length === 1) target = { change: active[0], why: 'the active change' };
    else if (active.length > 1) target = { change: null, ask: active, why: `${active.length} active changes: ask which one gets the pictures` };
    else {
      const last = subdirs(path.join(root, 'archive')).filter(n => /^\d{4}-\d{2}-\d{2}-/.test(n)).sort().pop();
      target = last ? { change: last, why: `no active change, so the pictures go with ${last}, archived last` } : { change: null, why: 'no OpenSpec change to put the pictures in' };
    }
  }
  let pkg = null;
  try { pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8').replace(/^\uFEFF/, '')); } catch { /* none or broken */ }
  const app = !pkg ? { run: null, why: "the app can't run here: there's no readable package.json" }
    : !pkg.scripts?.dev ? { run: null, why: "the app can't run here: package.json has no dev script" }
    : { run: 'npm run dev', why: `dev script: ${pkg.scripts.dev}` };
  return { ...target, app };
}

export function readManifest(c) {
  const file = path.join(visualDir(c), 'manifest.json');
  const text = read(file);
  if (text == null) throw new Error(`no visual check for ${c.change}: ${c.rel}/visual/manifest.json is missing`);
  let m;
  try { m = JSON.parse(text); } catch (e) { throw new Error(`${c.rel}/visual/manifest.json isn't valid JSON (${e.message})`); }
  if (!m || !Array.isArray(m.screens)) throw new Error(`${c.rel}/visual/manifest.json needs a "screens" list`);
  const list = k => (Array.isArray(m[k]) ? m[k].map(String) : []);
  const screens = m.screens.map((s, i) => {
    if (!s || typeof s.name !== 'string' || !s.name.trim()) throw new Error(`screen ${i + 1} in manifest.json has no name`);
    for (const k of ['desktop', 'phone']) {
      if (s[k] != null && (typeof s[k] !== 'string' || !PICTURE.test(s[k]))) throw new Error(`screen "${s.name}": ${k} must be a picture file name in visual/ (got ${JSON.stringify(s[k])})`);
    }
    return { name: s.name.trim(), caption: typeof s.caption === 'string' ? s.caption : '', desktop: s.desktop ?? null, phone: s.phone ?? null };
  });
  const finals = new Set(screens.flatMap(s => [s.desktop, s.phone]).filter(Boolean));
  const recommended = (Array.isArray(m.recommended) ? m.recommended : []).filter(r => r && finals.has(r.file)).slice(0, MAX_KEEP)
    .map(r => ({ file: r.file, why: typeof r.why === 'string' ? r.why : '' }));
  const keepMode = KEEP_MODES.includes(m.keepMode) ? m.keepMode : 'ask';
  return { screens, fixes: list('fixes'), mismatches: list('mismatches'), stillWrong: list('stillWrong'), taste: list('taste'), recommended, keepMode };
}

/** Width and height of a JPEG or PNG file, or null (verify I3: the page keeps its place while pictures load). */
export function pictureSize(file) {
  let b;
  try { b = fs.readFileSync(file); } catch { return null; }
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** The results page as HTML (spec: "Results on one local page"). Text is escaped, pictures are local names checked by readManifest. */
export function renderPage(change, m, { sizes = {}, kept = null } = {}) {
  const dims = f => (sizes[f] ? ` width="${sizes[f].width}" height="${sizes[f].height}"` : '');
  // After close, the pictures kept with the change lead the page (verify I2). Before, Claude's recommendation does.
  if (kept) m = { ...m, recommended: kept.map(f => ({ file: f, why: (m.recommended ?? []).find(r => r.file === f)?.why ?? '' })) };
  const rec = new Set((m.recommended ?? []).map(r => r.file));
  const phones = new Set(m.screens.map(s => s.phone).filter(Boolean));
  // Recommended pictures sized like the screens below, at most two to a row (the user's ask in the Acme trial).
  const rows = recs => recs.reduce((acc, r, i) => (i % 2 ? acc[acc.length - 1].push(r) : acc.push([r]), acc), []);
  const shot = (s, k, label) => s[k]
    ? `<figure${rec.has(s[k]) ? ' class="rec"' : ''}><a href="${esc(s[k])}" target="_blank" title="Open full size"><img src="${esc(s[k])}"${dims(s[k])} alt="${esc(`${s.name}, ${label}`)}" loading="lazy"></a><figcaption>${esc(label)} · <code>${esc(s[k])}</code>${rec.has(s[k]) ? ` · <strong>${kept ? 'kept' : 'recommended to keep'}</strong>` : ''}</figcaption></figure>`
    : `<figure class="none"><p>No ${esc(label.toLowerCase())} picture</p></figure>`;
  const section = (title, items, empty) => `<section><h2>${esc(title)}</h2>${items.length ? `<ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : `<p class="empty">${esc(empty)}</p>`}</section>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Visual check: ${esc(change)}</title>
<style>
  :root { color-scheme: light dark; --line: #8884; }
  body { font: 16px/1.5 system-ui, sans-serif; margin: 0 auto; padding: 24px; max-width: 1400px; }
  h1 { font-size: 1.5rem; margin: 0 0 4px; }
  h2 { font-size: 1.15rem; margin: 32px 0 8px; }
  .lead { margin: 0 0 24px; opacity: .8; }
  .screen { border-top: 1px solid var(--line); padding-top: 16px; margin-top: 24px; }
  .screen h2 { margin-top: 0; }
  .shots { display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; }
  figure { margin: 0; }
  figure:first-child { flex: 1 1 560px; min-width: 0; }
  figure:last-child { flex: 0 1 300px; }
  img { display: block; max-width: 100%; height: auto; border: 1px solid var(--line); border-radius: 6px; }
  figcaption { font-size: .875rem; opacity: .8; margin-top: 4px; }
  .none p, .empty { opacity: .7; font-style: italic; }
  li { margin: 4px 0; overflow-wrap: anywhere; }
  .recs .row { display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; margin-bottom: 24px; }
  .recs figure.desktop { flex: 1 1 560px; min-width: 0; max-width: calc(100% - 324px); }
  .recs figure.phone { flex: 0 1 300px; }
  @media (max-width: 900px) { .recs figure.desktop { max-width: 100%; } }
  figure.rec img { outline: 3px solid #2a7de1; outline-offset: 2px; }
</style>
</head>
<body>
<h1>Visual check: ${esc(change)}</h1>
<p class="lead">${m.screens.length} screen${m.screens.length === 1 ? '' : 's'}, ${m.fixes.length} fix${m.fixes.length === 1 ? '' : 'es'}, ${m.mismatches.length} mismatch${m.mismatches.length === 1 ? '' : 'es'} with the spec. This page stays on your computer.</p>
${kept && !kept.length ? '<section><h2>Kept with the change</h2><p class="empty">None: no pictures were kept.</p></section>' : ''}
${m.recommended?.length ? `<section><h2>${kept ? 'Kept with the change' : 'Recommended to keep'}</h2><div class="recs">${rows(m.recommended).map(row => `<div class="row">${row.map(r => `<figure class="rec ${phones.has(r.file) ? 'phone' : 'desktop'}"><a href="${esc(r.file)}" target="_blank" title="Open full size"><img src="${esc(r.file)}"${dims(r.file)} alt="${esc(r.file)}" loading="lazy"></a><figcaption><code>${esc(r.file)}</code><br>${esc(r.why)}</figcaption></figure>`).join('')}</div>`).join('')}</div></section>` : ''}
${section('What Claude fixed', m.fixes, 'Nothing needed fixing.')}
${section("Doesn't match the spec (not changed, your call)", m.mismatches, 'Everything matches the spec.')}
${m.stillWrong.length ? section('Still wrong after two tries (not fixed)', m.stillWrong, '') : ''}
${m.taste.length ? section('Questions of taste (asked, not changed)', m.taste, '') : ''}
${m.screens.map(s => `<section class="screen">
<h2>${esc(s.name)}</h2>
${s.caption ? `<p>${esc(s.caption)}</p>` : ''}
<div class="shots">${shot(s, 'desktop', 'Desktop')}${shot(s, 'phone', 'Phone')}</div>
</section>`).join('\n')}
</body>
</html>
`;
}

/** Writes visual/index.html and returns its path. */
export function page({ dir, change }) {
  const c = findChange(dir, change);
  const m = readManifest(c);
  const out = path.join(visualDir(c), 'index.html');
  const sizes = Object.fromEntries(m.screens.flatMap(s => [s.desktop, s.phone]).filter(Boolean).map(f => [f, pictureSize(path.join(visualDir(c), f))]).filter(([, v]) => v));
  let kept = null;
  try { kept = JSON.parse(read(path.join(visualDir(c), 'kept.json')))?.kept ?? null; } catch { /* not kept yet */ }
  fs.writeFileSync(out, renderPage(c.change, m, { sizes, kept }));
  return { path: out, url: pathToFileURL(out).href, rel: `${c.rel}/visual/index.html`, screens: m.screens.length, fixes: m.fixes.length, mismatches: m.mismatches.length };
}

/** Saves the keep choice made at the end of the check, so /kit:close asks no second time unless the user chose to be asked. */
export function keepMode({ dir, change, mode }) {
  if (!KEEP_MODES.includes(mode)) throw new Error(`--mode must be ${KEEP_MODES.join(', ')}`);
  const c = findChange(dir, change);
  readManifest(c);
  const file = path.join(visualDir(c), 'manifest.json');
  const raw = JSON.parse(read(file));
  raw.keepMode = mode;
  fs.writeFileSync(file, JSON.stringify(raw, null, 2) + '\n');
  return { change: c.change, mode };
}

/** Saves Claude's pick of up to 3 pictures to keep, each with its reason, in the manifest, and rebuilds the page (close step). */
export function recommend({ dir, change, picks }) {
  const c = findChange(dir, change);
  const recs = (picks ?? []).map(p => { const i = String(p).indexOf('::'); return i < 0 ? { file: String(p).trim(), why: '' } : { file: p.slice(0, i).trim(), why: p.slice(i + 2).trim() }; });
  if (recs.length > MAX_KEEP) throw new Error(`at most ${MAX_KEEP} pictures can be recommended, got ${recs.length}`);
  const finals = list({ dir, change }).pictures.map(p => p.file);
  for (const r of recs) if (!finals.includes(r.file)) throw new Error(`${r.file} isn't one of the final pictures of ${c.change} (${finals.join(', ') || 'none'})`);
  const file = path.join(visualDir(c), 'manifest.json');
  const raw = JSON.parse(read(file));
  raw.recommended = recs;
  fs.writeFileSync(file, JSON.stringify(raw, null, 2) + '\n');
  return { ...page({ dir, change }), recommended: recs };
}

// ---------- list and keep (D6)

/** The final pictures of a change: the ones the manifest lists that exist. Empty when there was no check. */
export function list({ dir, change }) {
  const c = findChange(dir, change);
  if (!fs.existsSync(path.join(visualDir(c), 'manifest.json'))) return { change: c.change, rel: c.rel, pictures: [] };
  const m = readManifest(c);
  const pictures = [];
  for (const s of m.screens) for (const k of ['desktop', 'phone']) {
    const f = s[k];
    if (!f || pictures.some(p => p.file === f)) continue;
    const abs = path.join(visualDir(c), f);
    if (!fs.existsSync(abs)) continue;
    pictures.push({ file: f, screen: s.name, width: k, caption: s.caption, kb: Math.round(fs.statSync(abs).size / 1024), path: abs });
  }
  return { change: c.change, rel: c.rel, pictures };
}

/** Copies the picked final pictures into <change>/pictures/. Refuses more than MAX_KEEP or a name that isn't a final picture. */
export function keep({ dir, change, pick }) {
  const names = [...new Set(String(pick ?? '').split(',').map(s => s.trim()).filter(Boolean))];
  if (names.length > MAX_KEEP) throw new Error(`at most ${MAX_KEEP} pictures can be kept, got ${names.length}`);
  const l = list({ dir, change });
  const c = findChange(dir, change);
  for (const n of names) if (!l.pictures.some(p => p.file === n)) throw new Error(`${n} isn't one of the final pictures of ${l.change} (${l.pictures.map(p => p.file).join(', ') || 'none'})`);
  if (!l.pictures.length) throw new Error(`${l.change} has no pictures to keep`);
  const kept = names.map(n => `${c.rel}/pictures/${n}`);
  const folder = path.join(c.path, 'pictures');
  // A second keep replaces the first: pictures kept before and not picked now are removed (code review C2).
  if (fs.existsSync(folder)) for (const f of fs.readdirSync(folder)) if (PICTURE.test(f) && !names.includes(f)) fs.rmSync(path.join(folder, f));
  if (fs.existsSync(folder) && !fs.readdirSync(folder).length) fs.rmdirSync(folder);
  if (names.length) {
    fs.mkdirSync(folder, { recursive: true });
    for (const n of names) fs.copyFileSync(path.join(visualDir(c), n), path.join(folder, n));
  }
  // A local marker in the ignored working folder: a second /kit:close doesn't ask again, even when none were kept.
  fs.writeFileSync(path.join(visualDir(c), 'kept.json'), JSON.stringify({ kept: names }) + '\n');
  page({ dir, change }); // the page now shows what was kept
  return { kept, folder: names.length ? `${c.rel}/pictures` : null };
}

/** For /kit:close facts: how many final pictures, and whether the keep question was already answered. */
export function closeFacts(dir, change) {
  try {
    const l = list({ dir, change });
    const c = findChange(dir, change);
    const asked = fs.existsSync(path.join(visualDir(c), 'kept.json'));
    const mode = l.pictures.length ? readManifest(c).keepMode : null;
    return { final: l.pictures.length, asked, mode, kept: asked ? (JSON.parse(read(path.join(visualDir(c), 'kept.json')))?.kept ?? []) : [] };
  } catch (e) { return { final: 0, asked: false, kept: [], error: e.message }; }
}

/** Should close warn that kept pictures will be public once pushed? Only a private repository skips it (D7). */
export function visibility(dir, run) {
  const v = repoVisibility(dir, run);
  return { ...v, warn: v.visibility !== 'private' };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const dir = path.resolve(opt('--dir') ?? '.');
  const json = args.includes('--json');
  const change = opt('--change');
  const say = (obj, text) => console.log(json ? JSON.stringify(obj, null, 2) : text);
  try {
    if (args[0] === 'start') {
      const r = start({ dir, change });
      say(r, `${r.change ? `pictures go with: ${r.change} (${r.why})` : r.why}${r.ask ? `\n  ${r.ask.join(', ')}` : ''}\n${r.app.run ? `app: ${r.app.run} (${r.app.why})` : r.app.why}`);
    } else if (args[0] === 'offer') { const o = offer({ dir, change }); say(o, `${o.offer}: ${o.why}`); }
    else if (args[0] === 'page') { const p = page({ dir, change }); say(p, `${p.path}\n${p.url}`); }
    else if (args[0] === 'recommend') {
      const picks = args.flatMap((a, i) => (a === '--rec' ? [args[i + 1]] : []));
      const r = recommend({ dir, change, picks });
      say(r, `${r.recommended.map(x => `recommended ${x.file}${x.why ? `: ${x.why}` : ''}`).join('\n') || 'recommended none'}\n${r.path}\n${r.url}`);
    }
    else if (args[0] === 'list') {
      const l = list({ dir, change });
      say(l, l.pictures.length ? l.pictures.map(p => `${p.file}  ${p.screen}, ${p.width}, ${p.kb} KB`).join('\n') : `no pictures for ${l.change}`);
    } else if (args[0] === 'keep-mode') {
      const k = keepMode({ dir, change, mode: opt('--mode') });
      say(k, `${k.change}: ${k.mode === 'claude' ? 'Claude picks at close' : k.mode === 'none' ? 'no pictures kept' : 'ask at close'}`);
    } else if (args[0] === 'keep') {
      const k = keep({ dir, change, pick: opt('--pick') });
      say(k, k.kept.length ? `kept ${k.kept.length}: ${k.kept.join(', ')}` : 'kept none');
    } else if (args[0] === 'visibility') {
      const v = visibility(dir);
      say(v, `repo: ${v.visibility}${v.why ? ` (${v.why})` : ''}\nwarn: ${v.warn ? 'yes, kept pictures will be public once pushed' : 'no, the repository is private'}`);
    } else throw new Error('usage: visual.mjs <start|offer|page|recommend|list|keep-mode|keep|visibility> --dir <project> [--change <name>] [--pick a.jpg,b.jpg] [--rec "a.jpg::why"]... [--mode claude|ask|none] [--json]');
  } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 1; }
}
