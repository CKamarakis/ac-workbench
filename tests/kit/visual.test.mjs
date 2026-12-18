// visual-check D3, D4, D6, D7, D9 (spec: visual-check).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { classify, start, namedFiles, offer, page, recommend, keepMode, closeFacts, renderPage, readManifest, list, keep, visibility, MAX_KEEP } from '../../plugins/kit/scripts/visual.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
const SCRIPT = path.resolve('plugins/kit/scripts/visual.mjs');
const cli = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { encoding: 'utf8' });

/** A project with one active change whose tasks.md is `tasks`. web-ui unless webui is false. */
function project({ tasks = '', design = '', webui = true, archived = false } = {}) {
  const d = tmpDir('kit-visual-');
  w(d, '.claude/kit.json', JSON.stringify({ project_type: webui ? 'web-ui' : 'cli' }));
  const rel = archived ? 'openspec/changes/archive/2026-12-18-a-page' : 'openspec/changes/a-page';
  w(d, `${rel}/proposal.md`, '# P\n');
  w(d, `${rel}/tasks.md`, tasks);
  w(d, `${rel}/design.md`, design);
  return { d, rel };
}

test('visual-check: Change with a screen - a new settings page gets the question', () => {
  const { d } = project({ tasks: '- [ ] 1.1 Add `app/settings/page.tsx` with the form\n' });
  const o = offer({ dir: d, change: 'a-page' });
  assert.equal(o.offer, 'ask');
  assert.match(o.why, /screen files: app\/settings\/page\.tsx/);
});

test('visual-check: a plan naming only a page\'s tests gets the question (trial on Acme)', () => {
  const o = offer({ dir: project({ tasks: '- [ ] 1.1 Update `tests/browser/item-page-header.test.ts` and `item-view.dom.test.ts`\n' }).d, change: 'a-page' });
  assert.equal(o.offer, 'ask');
  assert.match(o.why, /unclear/);
});

test('visual-check: Change without a screen - a database script gets no question', () => {
  const { d } = project({ tasks: '- [ ] 1.1 Write `supabase/migrations/0042_add_index.sql`\n- [ ] 1.2 Update `scripts/backfill.mjs`\n', design: 'See design.md and README.md.\n' });
  const o = offer({ dir: d, change: 'a-page' });
  assert.equal(o.offer, 'no');
  assert.match(o.why, /no screen files/);
});

test('visual-check: Unclear whether it touches a screen - a shared helper gets the same question', () => {
  const { d } = project({ tasks: '- [ ] 1.1 Change `src/lib/format-date.ts` to show the weekday\n' });
  const o = offer({ dir: d, change: 'a-page' });
  assert.equal(o.offer, 'ask');
  assert.match(o.why, /unclear.*src\/lib\/format-date\.ts/);
});

test('visual-check: a plan naming no files, or only docs, is unclear, so it asks', () => {
  assert.equal(offer({ dir: project({ tasks: '- [ ] 1.1 Make the header nicer\n' }).d, change: 'a-page' }).offer, 'ask');
  const o = offer({ dir: project({ tasks: '- [ ] 1.1 Update PRODUCT.md and notes.txt\n' }).d, change: 'a-page' });
  assert.equal(o.offer, 'ask');
  assert.match(o.why, /name no files/);
});

test('visual-check: Not a web-ui project - no question, whatever the plan names', () => {
  const o = offer({ dir: project({ tasks: '- [ ] 1.1 Add `app/settings/page.tsx`\n', webui: false }).d, change: 'a-page' });
  assert.equal(o.offer, 'no');
  assert.match(o.why, /not a web-ui project/);
});

test('visual-check: files are sorted into screen, not a screen and unclear', () => {
  for (const f of ['app/settings/page.tsx', 'src/components/Header.ts', 'styles/main.css', 'src/App.vue', 'index.html', 'src/routes/home.js']) assert.equal(classify(f), 'ui', f);
  for (const f of ['app/api/users/route.ts', 'scripts/seed.mjs', 'db/schema.sql', 'package.json', 'server/index.ts']) assert.equal(classify(f), 'not-ui', f);
  // a test says nothing certain: a plan naming only a page's tests still changes that page (trial on Acme)
  for (const f of ['src/lib/format.ts', 'utils/money.js', 'src/components/Header.test.tsx', 'item-view.dom.test.ts', 'tests/browser/item-page-header.test.ts', 'tests/e2e/helpers.ts']) assert.equal(classify(f), 'unclear', f);
  assert.deepEqual(namedFiles('Edit `a/b.tsx`, then a/b.tsx again and c.css. Version 0.1.26, e.g. nothing. Built on Next.js and Node.js.'), ['a/b.tsx', 'c.css']);
});

const MANIFEST = {
  screens: [
    { name: 'Settings', caption: 'The new settings page', desktop: 'settings-desktop.jpg', phone: 'settings-phone.jpg' },
    { name: 'Header <b>', caption: 'Header & menu', desktop: 'header-desktop.jpg', phone: 'header-phone.jpg' },
  ],
  fixes: ['Save button no longer covers the last field on phone', 'Long names wrap in the header'],
  mismatches: ['The spec says a "Cancel" link, the page has none'],
  stillWrong: [],
  taste: [],
};
function checked({ archived = false, manifest = MANIFEST, files = ['settings-desktop.jpg', 'settings-phone.jpg', 'header-desktop.jpg', 'header-phone.jpg', 'settings-phone-before.jpg'] } = {}) {
  const p = project({ archived });
  w(p.d, `${p.rel}/visual/manifest.json`, JSON.stringify(manifest));
  for (const f of files) w(p.d, `${p.rel}/visual/${f}`, 'x'.repeat(2048));
  return p;
}

test('visual-check: Page after the check - screens at both widths with captions, the fixes and the mismatch', () => {
  const { d, rel } = checked();
  const r = page({ dir: d, change: 'a-page' });
  assert.equal(r.rel, `${rel}/visual/index.html`);
  const html = fs.readFileSync(r.path, 'utf8');
  for (const s of ['settings-desktop.jpg', 'settings-phone.jpg', 'The new settings page', 'Save button no longer covers', 'Long names wrap', 'Cancel', 'Desktop', 'Phone']) assert.ok(html.includes(s), s);
  assert.match(html, /2 screens, 2 fixes, 1 mismatch/);
  assert.ok(html.includes('Header &lt;b&gt;') && html.includes('Header &amp; menu'), 'text is escaped');
  assert.ok(!html.includes('<b>'), 'no raw HTML from the manifest');
  assert.ok(!html.includes('settings-phone-before.jpg'), 'before-fix pictures are not on the page');
  assert.equal(cli('page', '--dir', d, '--change', 'a-page').stdout.split(/\r?\n/)[0], r.path);
});

test('visual-check: Still wrong after two retakes - listed on the page, not as a fix', () => {
  const html = renderPage('a-page', { ...MANIFEST, stillWrong: ['Phone: the title is still cut off'], screens: [] });
  assert.match(html, /Still wrong after two tries/);
  assert.match(html, /the title is still cut off/);
});

test('visual-check: a bad manifest is refused with the reason', () => {
  const { d } = checked({ manifest: { screens: [{ name: 'X', desktop: '../../secret.txt' }] } });
  assert.throws(() => page({ dir: d, change: 'a-page' }), /desktop must be a picture file name/);
  const none = project();
  assert.throws(() => page({ dir: none.d, change: 'a-page' }), /manifest\.json is missing/);
  const r = cli('page', '--dir', none.d, '--change', 'a-page');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^error: no visual check/);
});

test('visual-check: list offers the final pictures only, not the before-fix ones (ready D3)', () => {
  const { d } = checked({ archived: true });
  const l = list({ dir: d, change: 'a-page' });
  assert.deepEqual(l.pictures.map(p => p.file), ['settings-desktop.jpg', 'settings-phone.jpg', 'header-desktop.jpg', 'header-phone.jpg']);
  assert.equal(l.pictures[0].kb, 2);
  assert.equal(l.pictures[1].width, 'phone');
});

test('visual-check: Two pictures kept - copied into the archived change\'s pictures folder', () => {
  const { d, rel } = checked({ archived: true });
  const k = keep({ dir: d, change: 'a-page', pick: 'settings-desktop.jpg,settings-phone.jpg' });
  assert.deepEqual(k.kept, [`${rel}/pictures/settings-desktop.jpg`, `${rel}/pictures/settings-phone.jpg`]);
  assert.deepEqual(fs.readdirSync(path.join(d, rel, 'pictures')).sort(), ['settings-desktop.jpg', 'settings-phone.jpg']);
});

test('visual-check: None kept - no pictures folder', () => {
  const { d, rel } = checked({ archived: true });
  assert.deepEqual(keep({ dir: d, change: 'a-page', pick: '' }).kept, []);
  assert.equal(fs.existsSync(path.join(d, rel, 'pictures')), false);
  assert.match(cli('keep', '--dir', d, '--change', 'a-page').stdout, /kept none/);
});

test('visual-check: keep refuses more than 3, a before-fix picture, or a name outside the folder', () => {
  const { d, rel } = checked({ archived: true });
  assert.equal(MAX_KEEP, 3);
  assert.throws(() => keep({ dir: d, change: 'a-page', pick: 'settings-desktop.jpg,settings-phone.jpg,header-desktop.jpg,header-phone.jpg' }), /at most 3/);
  assert.throws(() => keep({ dir: d, change: 'a-page', pick: 'settings-phone-before.jpg' }), /isn't one of the final pictures/);
  assert.throws(() => keep({ dir: d, change: 'a-page', pick: '../proposal.md' }), /isn't one of the final pictures/);
  assert.equal(fs.existsSync(path.join(d, rel, 'pictures')), false, 'nothing copied on a refusal');
});

test('visual-check: No pictures - list is empty when there was no check', () => {
  const { d } = project({ archived: true });
  assert.deepEqual(list({ dir: d, change: 'a-page' }).pictures, []);
  assert.match(cli('list', '--dir', d, '--change', 'a-page').stdout, /no pictures for a-page/);
});

test('visual-check: Public repository - the warning shows for public and unknown, not for private', () => {
  const d = tmpDir('kit-visual-vis-');
  spawnSync('git', ['init', '-q'], { cwd: d });
  spawnSync('git', ['remote', 'add', 'origin', 'https://github.com/someone/app.git'], { cwd: d });
  const gh = (status, out) => () => ({ status, stdout: out, stderr: status ? 'not signed in' : '' });
  assert.equal(visibility(d, gh(0, 'PUBLIC\n')).warn, true);
  assert.equal(visibility(d, gh(0, 'PRIVATE\n')).warn, false);
  assert.equal(visibility(d, gh(0, 'INTERNAL\n')).warn, false);
  const unknown = visibility(d, gh(1, ''));
  assert.equal(unknown.visibility, 'unknown');
  assert.equal(unknown.warn, true);
  const noRemote = tmpDir('kit-visual-vis-');
  spawnSync('git', ['init', '-q'], { cwd: noRemote });
  assert.equal(visibility(noRemote).warn, true, 'no remote counts as public');
});

test('visual-check: readManifest keeps missing lists empty', () => {
  const { d } = checked({ manifest: { screens: [{ name: 'Only desktop', desktop: 'a.jpg' }] }, files: ['a.jpg'] });
  const m = readManifest({ path: path.join(d, 'openspec/changes/a-page'), rel: 'openspec/changes/a-page', change: 'a-page' });
  assert.deepEqual([m.fixes, m.mismatches, m.stillWrong, m.taste], [[], [], [], []]);
  assert.match(renderPage('a-page', m), /No phone picture/);
});

test('visual-check: Claude recommends up to 3 with reasons, shown at the top of the page with file names (trial on Acme)', () => {
  const { d, rel } = checked({ archived: true });
  const r = recommend({ dir: d, change: 'a-page', picks: ['settings-desktop.jpg::The new settings page', 'settings-phone.jpg::The fixed phone layout'] });
  assert.match(r.url, /^file:\/\/\/.*index\.html$/);
  const html = fs.readFileSync(r.path, 'utf8');
  assert.match(html, /<h2>Recommended to keep<\/h2>[\s\S]*settings-desktop\.jpg[\s\S]*The new settings page[\s\S]*The fixed phone layout/);
  assert.match(html, /Desktop · <code>header-desktop\.jpg<\/code><\/figcaption>/, 'every picture shows its file name');
  assert.equal((html.match(/recommended to keep<\/strong>/g) ?? []).length, 2);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, rel, 'visual/manifest.json'), 'utf8')).recommended.map(x => x.file), ['settings-desktop.jpg', 'settings-phone.jpg']);
  assert.throws(() => recommend({ dir: d, change: 'a-page', picks: ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'] }), /at most 3/);
  assert.throws(() => recommend({ dir: d, change: 'a-page', picks: ['settings-phone-before.jpg::x'] }), /isn't one of the final pictures/);
  const out = cli('recommend', '--dir', d, '--change', 'a-page', '--rec', 'header-phone.jpg::Header on a phone');
  assert.match(out.stdout, /^recommended header-phone\.jpg: Header on a phone\n.*index\.html\nfile:\/\/\//);
});

test('visual-check: the keep choice is made once at the check and close reads it (trial on Acme)', () => {
  const { d } = checked({ archived: true });
  assert.equal(closeFacts(d, 'a-page').mode, 'ask', 'no choice yet: close asks');
  keepMode({ dir: d, change: 'a-page', mode: 'claude' });
  assert.equal(closeFacts(d, 'a-page').mode, 'claude');
  assert.match(cli('keep-mode', '--dir', d, '--change', 'a-page', '--mode', 'none').stdout, /a-page: no pictures kept/);
  assert.equal(closeFacts(d, 'a-page').mode, 'none');
  assert.throws(() => keepMode({ dir: d, change: 'a-page', mode: 'later' }), /--mode must be claude, ask, none/);
  assert.equal(closeFacts(project({ archived: true }).d, 'a-page').mode, null, 'no pictures, no mode');
});

test('visual-check: on the page, recommended desktop pictures get the wide column and phone pictures the narrow one', () => {
  const html = renderPage('a-page', { ...MANIFEST, recommended: [{ file: 'settings-desktop.jpg', why: 'a' }, { file: 'settings-phone.jpg', why: 'b' }] });
  assert.match(html, /<figure class="rec desktop"><a href="settings-desktop\.jpg"/);
  assert.match(html, /<figure class="rec phone"><a href="settings-phone\.jpg"/);
});

test('visual-check: recommended pictures go at most two to a row, sized like the screens below (trial on Acme)', () => {
  const recs = ['settings-desktop.jpg', 'settings-phone.jpg', 'header-desktop.jpg'].map(file => ({ file, why: 'x' }));
  const html = renderPage('a-page', { ...MANIFEST, recommended: recs });
  const rows = html.split('<div class="recs">')[1].split('</section>')[0].match(/<div class="row">/g);
  assert.equal(rows.length, 2);
  assert.match(html, /\.recs figure\.desktop \{ flex: 1 1 560px/);
});

test('visual-check: each picture on the page links to its full size (verify I1)', () => {
  const html = renderPage('a-page', { ...MANIFEST, recommended: [{ file: 'settings-phone.jpg', why: 'x' }] });
  assert.match(html, /<a href="settings-desktop\.jpg" target="_blank" title="Open full size"><img src="settings-desktop\.jpg"/);
  assert.equal((html.match(/<a href="settings-phone\.jpg"/g) ?? []).length, 2, 'in the recommended row and in its screen');
});

test('visual-check: a second keep replaces the first, and Windows paths and component names are read right (code review C2, C8)', () => {
  const { d, rel } = checked({ archived: true });
  keep({ dir: d, change: 'a-page', pick: 'settings-desktop.jpg,settings-phone.jpg,header-desktop.jpg' });
  keep({ dir: d, change: 'a-page', pick: 'header-phone.jpg' });
  assert.deepEqual(fs.readdirSync(path.join(d, rel, 'pictures')), ['header-phone.jpg']);
  keep({ dir: d, change: 'a-page', pick: '' });
  assert.equal(fs.existsSync(path.join(d, rel, 'pictures')), false, 'none kept: folder gone');
  assert.deepEqual(namedFiles('Edit supabase\\functions\\x.ts and src\\components\\Header.js, built on React.js'), ['supabase/functions/x.ts', 'src/components/Header.js']);
  assert.equal(classify('supabase/functions/x.ts'), 'not-ui');
  assert.deepEqual(namedFiles('Add `Button.js`'), ['Button.js']);
});

test('visual-check: a screen named only in words still gets the question (verify V3)', () => {
  const { d } = project({ tasks: '- [ ] 1.1 Write `db/migrations/0042_add.sql` for the new settings page\n' });
  const o = offer({ dir: d, change: 'a-page' });
  assert.equal(o.offer, 'ask');
  assert.match(o.why, /mentions "page"/);
});

test('visual-check: after close the page shows what was kept, and pictures have their size (verify I2, I3)', () => {
  const { d, rel } = checked({ archived: true });
  // a real 2x1 PNG header for the size reader
  const png = Buffer.alloc(33); png.writeUInt32BE(0x89504e47, 0); png.writeUInt32BE(1280, 16); png.writeUInt32BE(800, 20);
  fs.writeFileSync(path.join(d, rel, 'visual', 'settings-desktop.jpg'), png);
  keep({ dir: d, change: 'a-page', pick: 'settings-desktop.jpg' });
  const html = fs.readFileSync(path.join(d, rel, 'visual', 'index.html'), 'utf8');
  assert.match(html, /<h2>Kept with the change<\/h2>/);
  assert.match(html, /<img src="settings-desktop\.jpg" width="1280" height="800"/);
  assert.match(html, /settings-desktop\.jpg<\/code> · <strong>kept<\/strong>/);
  keep({ dir: d, change: 'a-page', pick: '' });
  assert.match(fs.readFileSync(path.join(d, rel, 'visual', 'index.html'), 'utf8'), /None: no pictures were kept/);
});

test("visual-check: Asked for directly - start picks the change that gets the pictures (verify X4)", () => {
  const { d } = project({});
  assert.deepEqual([start({ dir: d }).change, start({ dir: d }).why], ['a-page', 'the active change']);
  fs.mkdirSync(path.join(d, 'openspec', 'changes', 'b-page'));
  const two = start({ dir: d });
  assert.equal(two.change, null);
  assert.deepEqual(two.ask, ['a-page', 'b-page']);
  assert.equal(start({ dir: d, change: 'b-page' }).change, 'b-page');
  fs.rmSync(path.join(d, 'openspec', 'changes', 'a-page'), { recursive: true });
  fs.rmSync(path.join(d, 'openspec', 'changes', 'b-page'), { recursive: true });
  fs.mkdirSync(path.join(d, 'openspec', 'changes', 'archive', '2026-12-01-old'), { recursive: true });
  fs.mkdirSync(path.join(d, 'openspec', 'changes', 'archive', '2026-12-18-new'), { recursive: true });
  assert.match(start({ dir: d }).why, /no active change, so the pictures go with 2026-12-18-new, archived last/);
});

test("visual-check: App can't run - start says why in one line when there's no dev script", () => {
  const { d } = project({});
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ scripts: { build: 'x' } }));
  assert.deepEqual(start({ dir: d }).app, { run: null, why: "the app can't run here: package.json has no dev script" });
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ scripts: { dev: 'next dev' } }));
  assert.equal(start({ dir: d }).app.run, 'npm run dev');
  fs.rmSync(path.join(d, 'package.json'));
  assert.match(start({ dir: d }).app.why, /no readable package\.json/);
});

test('visual-check: Spec mismatch - listed on the page under its own heading, not as a fix', () => {
  const html = renderPage('a-page', MANIFEST);
  assert.match(html, /The spec says a &quot;Cancel&quot; link, the page has none|The spec says a "Cancel" link, the page has none/);
  assert.match(html, /1 mismatch with the spec/);
  assert.match(html, /Doesn(&#39;|')t match the spec \(not changed, your call\)/);
});
