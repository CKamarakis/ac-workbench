// change-reports groups 4-5: reports in the docs model, the Reports tab, search, links both ways, the reports-only page,
// and the capability intro (spec: living-docs, change-reports).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildModel, build, buildReports, findReports, parseNote, scan } from '../../plugins/kit/scripts/docs.mjs';
import { renderPage } from '../../plugins/kit/scripts/docs-page.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const REPORT_CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'plugins', 'kit', 'scripts', 'report.mjs');
const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
const exists = (d, rel) => fs.existsSync(path.join(d, rel));
const SPEC = (name, reqs = ['R']) => `# ${name}\n\n## Purpose\nP.\n\n## Requirements\n\n${reqs.map(r => `### Requirement: ${r}\nThe app SHALL r.\n\n#### Scenario: s\n- **WHEN** a\n- **THEN** b\n`).join('\n')}`;
const DELTA = '## ADDED Requirements\n\n### Requirement: R\nThe app SHALL r.\n\n#### Scenario: s\n- **WHEN** a\n- **THEN** b\n';

const report = ({ change, date, mode = 'short', categories = 'Feature, Added', extra = '' }) => `---
change: ${change}
date: ${date}
mode: ${mode}
categories: ${categories}
---
# ${change} title

## What
Built ${change}.

## Why
Because.

## You should know
- One thing.

## Still open
Nothing.

## How it was checked
npm test.

## Capabilities
- see the specs
${mode === 'detailed' ? `
## Decisions
| Picked | Instead of | Downside |
|---|---|---|
| A dry run first | Write at once | Slower |

## Different from the plan
None.

## Review findings
| Source | Finding | Outcome |
|---|---|---|
| code | Missing escape in the title | fixed in abc123 |

## Loose ends
None.
` : ''}${extra}`;

/** A project with specs, two archived changes (one with a report) and an active change with a report. */
function project({ docs = true } = {}) {
  const d = tmpDir('kit-docs-reports-');
  w(d, 'openspec/specs/skill-routing/spec.md', SPEC('skill-routing', ['Routing block', 'Archive lane']));
  w(d, 'openspec/specs/quality-gates/spec.md', SPEC('quality-gates'));
  w(d, 'openspec/changes/archive/2026-11-28-openspec-2-migration/proposal.md', '# P\n\n## Why\nMove to OpenSpec 2.\n');
  w(d, 'openspec/changes/archive/2026-11-28-openspec-2-migration/specs/skill-routing/spec.md', DELTA);
  w(d, 'openspec/changes/archive/2026-11-28-openspec-2-migration/report.md', report({ change: 'openspec-2-migration', date: '2026-11-28', mode: 'detailed', categories: 'Migration, Breaking, Added' }));
  w(d, 'openspec/changes/archive/2026-11-06-verify-test-timeout/proposal.md', '# P\n\n## Why\nTests ran forever.\n');
  w(d, 'openspec/changes/archive/2026-11-06-verify-test-timeout/specs/skill-routing/spec.md', DELTA);
  w(d, 'openspec/changes/archive/2026-11-06-verify-test-timeout/specs/quality-gates/spec.md', DELTA);
  w(d, 'openspec/changes/a-api/proposal.md', '# P\n');
  w(d, 'openspec/changes/a-api/report.md', report({ change: 'a-api', date: '2026-11-30', categories: 'Fix' }));
  if (docs) w(d, 'knowledge/docs/skill-routing.md', '## Why\n- **Routing block**: so steps route.\n');
  return d;
}

// 4.1 buildModel reports
test('buildModel lists every kept report, newest first, with the capabilities and counts of its change', () => {
  const d = project();
  const m = buildModel({ dir: d });
  assert.deepEqual(m.reports.map(r => [r.change, r.archived, r.date]), [['a-api', false, '2026-11-30'], ['openspec-2-migration', true, '2026-11-28']]);
  const mig = m.reports[1];
  assert.deepEqual(mig.capabilities, ['skill-routing']);
  assert.equal(mig.counts.Added, 1);
  assert.equal(mig.file, 'openspec/changes/archive/2026-11-28-openspec-2-migration/report.md');
  assert.deepEqual(findReports(d).map(r => r.change), ['a-api', 'openspec-2-migration']);
});

// 4.2 Reports tab
test('Short and detailed on the page: short sections show, the detailed ones sit behind the switch', () => {
  const html = renderPage(buildModel({ dir: project() }));
  const card = html.slice(html.indexOf('data-report="2026-11-28-openspec-2-migration"'));
  const head = card.slice(0, card.indexOf('<div class="detail">'));
  for (const s of ['What', 'Why', 'You should know', 'Still open', 'How it was checked', 'Capabilities']) assert.match(head, new RegExp(`<dt>${s}</dt>`));
  assert.match(card, /<button type="button" data-m="detailed" aria-pressed="false">Detailed<\/button>/);
  const detail = card.slice(card.indexOf('<div class="detail">'), card.indexOf('</article>'));
  for (const s of ['Decisions', 'Different from the plan', 'Review findings', 'Loose ends']) assert.match(detail, new RegExp(`<h4>${s}</h4>`));
  assert.match(detail, /<td>A dry run first<\/td><td>Write at once<\/td><td>Slower<\/td>/);
  assert.match(html, /\.report\.detailed \.detail\{display:block\}/);
  // A short report has no switch.
  const api = html.slice(html.indexOf('data-report="a-api"'), html.indexOf('data-report="2026-11-28-openspec-2-migration"'));
  assert.doesNotMatch(api, /data-m="detailed"/);
  assert.match(api, /short report<\/p>/);
  assert.match(html, /data-all="short">All short<\/button><button type="button" data-all="detailed">All detailed/);
});

test('Filter by category: each report carries its categories, counted chips solid and confirmed ones outlined', () => {
  const html = renderPage(buildModel({ dir: project() }));
  assert.match(html, /data-report="2026-11-28-openspec-2-migration" data-cats="Migration\|Breaking\|Added"/);
  assert.match(html, /data-report="a-api" data-cats="Fix"/);
  assert.match(html, /<span class="chip counted" title="1 requirement added">Added <b>1<\/b><\/span><span class="chip judged">Migration<\/span><span class="chip judged">Breaking<\/span>/);
  assert.match(html, /\.chip\.judged\{background:transparent;border:1px dashed var\(--mute\)/);
  // Filters: All, then counted ones, then the fixed list, only the ones in use.
  assert.match(html, /data-cat="" aria-pressed="true">All<\/button><button type="button" class="chip" data-cat="Added"[^>]*>Added<\/button><button[^>]*data-cat="Fix"[^>]*>Fix<\/button><button[^>]*data-cat="Migration"/);
  assert.match(html, /\('\|'\+el\.getAttribute\('data-cats'\)\+'\|'\)\.indexOf\('\|'\+cat\+'\|'\)/);
});

test('No reports yet: the Reports tab names /kit:report', () => {
  const d = tmpDir('kit-docs-reports-');
  w(d, 'openspec/specs/x/spec.md', SPEC('x'));
  const html = renderPage(buildModel({ dir: d }));
  assert.match(html, /No reports kept yet\. Run <code>\/kit:report<\/code> on a change/);
  assert.match(html, /<a href="#reports" data-tab="reports">Reports<span class="n">0<\/span><\/a>/);
  assert.match(html, /<a href="#overview" data-tab="caps">Capabilities<\/a>/);
});

test('Hand edit kept: an unknown section shows on the page, in place', () => {
  const d = project();
  w(d, 'openspec/changes/a-api/report.md', report({ change: 'a-api', date: '2026-11-30', categories: 'Fix', extra: '\n## My notes\nI liked it.\n' }));
  const html = renderPage(buildModel({ dir: d }));
  assert.match(html, /<dt>My notes<\/dt><dd><p>I liked it\.<\/p><\/dd>/);
});

test('Markup in report text is escaped on the page', () => {
  const d = project();
  w(d, 'openspec/changes/a-api/report.md', report({ change: 'a-api', date: '2026-11-30', categories: 'Fix' }).replace('Built a-api.', 'Built <script>alert(1)</script> and **bold**.'));
  const html = renderPage(buildModel({ dir: d }));
  assert.ok(!html.includes('<script>alert'));
  assert.match(html, /Built &lt;script&gt;alert\(1\)&lt;\/script&gt; and <b>bold<\/b>\./);
});

// 4.3 search
test('Search a decision: the Reports search text covers the report, its decisions and findings', () => {
  const html = renderPage(buildModel({ dir: project() }));
  const text = /data-report="2026-11-28-openspec-2-migration"[^>]*data-text="([^"]*)"/.exec(html)[1];
  assert.match(text, /dry run/);
  assert.match(text, /missing escape in the title/);
  assert.match(text, /move|built openspec-2-migration/);
  const api = /data-report="a-api"[^>]*data-text="([^"]*)"/.exec(html)[1];
  assert.doesNotMatch(api, /dry run/);
  assert.match(html, /<input type="search" id="rq"/);
  // Search and filter work together: both must match.
  assert.match(html, /hit=\(!q\|\|el\.getAttribute\('data-text'\)\.indexOf\(q\)>=0\)&&\(!cat\|\|/);
});

test('Search a capability: names, titles, intro and requirement names, and a product shows when one inside it matches', () => {
  const d = project();
  w(d, 'knowledge/docs/quality-gates.md', '---\ntitle: Checks before closing a change\n---\n## In short\nTests and reviews before archive.\n');
  const html = renderPage(buildModel({ dir: d }));
  const routing = /data-path="skill-routing"[^>]*data-text="([^"]*)"/.exec(html)[1];
  assert.match(routing, /archive lane/);
  assert.match(routing, /routing block/);
  const gates = /data-path="quality-gates"[^>]*data-text="([^"]*)"/.exec(html)[1];
  assert.match(gates, /checks before closing a change/);
  assert.match(gates, /tests and reviews before archive/);
  assert.match(html, /<input type="search" id="cq" class="search" placeholder="Search capabilities \(press \/\)"/);
  assert.match(html, /li\.querySelector\('li\[data-text\]:not\(\[hidden\]\)'\)/);
});

// 4.4 links both ways
test('From report to capability: a report links each capability its change touched', () => {
  const html = renderPage(buildModel({ dir: project() }));
  const card = html.slice(html.indexOf('data-report="2026-11-28-openspec-2-migration"'));
  // The plain title shows, with the spec name in the link's tooltip; both are searchable.
  assert.match(card, /<div class="caplinks"><a href="#spec\/skill-routing" title="skill-routing">Skill routing<\/a><\/div>/);
  assert.match(/data-report="2026-11-28-openspec-2-migration"[^>]*data-text="([^"]*)"/.exec(html)[1], /skill routing/);
});

test('From history to report: a history entry links to its kept report; Change without a report shows as today', () => {
  const html = renderPage(buildModel({ dir: project() }));
  const page = html.slice(html.indexOf('data-page="spec:skill-routing"'));
  assert.match(page, /<li><b><a href="#report\/2026-11-28-openspec-2-migration">openspec-2-migration<\/a><\/b><span class="tag">report<\/span>/);
  assert.match(page, /<li><b>verify-test-timeout<\/b> · 2026-11-06/);
  // The page script opens the Reports tab for #report/<folder> and shows a report a filter had hidden.
  assert.match(html, /h\.indexOf\('report\/'\)===0/);
  assert.match(html, /if\(el&&el\.hidden\)\{var q=document\.getElementById\('rq'\);if\(q\)q\.value='';setCat\('',true\);\}/);
});

// Review fixes (verify 2026-12-04)
test('two kept reports with the same change name get their own links', () => {
  const d = project();
  w(d, 'openspec/changes/openspec-2-migration/proposal.md', '# P\n');
  w(d, 'openspec/changes/openspec-2-migration/report.md', report({ change: 'openspec-2-migration', date: '2026-12-01', categories: 'Fix' }));
  const html = renderPage(buildModel({ dir: d }));
  assert.match(html, /data-report="openspec-2-migration"/);
  assert.match(html, /data-report="2026-11-28-openspec-2-migration"/);
  assert.match(html, /href="#report\/openspec-2-migration"/);
  assert.match(html, /href="#report\/2026-11-28-openspec-2-migration"/);
});

test('a search match only in the detailed sections opens them; filter and search live in the address', () => {
  const html = renderPage(buildModel({ dir: project() }));
  const short = /data-report="2026-11-28-openspec-2-migration"[^>]*data-text-short="([^"]*)"/.exec(html)[1];
  assert.doesNotMatch(short, /dry run/);
  assert.match(short, /built openspec-2-migration/);
  assert.match(html, /if\(q&&el\.getAttribute\('data-text-short'\)\.indexOf\(q\)<0&&el\.querySelector\('\[data-m\]'\)\)setMode\(el,'detailed'\)/);
  assert.match(html, /history\.replaceState\(null,'','#reports'\+/);
  assert.match(html, /h\.indexOf\('reports\?'\)===0/);
  assert.match(html, /<p class="legend" id="rcount" role="status" aria-live="polite">2 reports<\/p>/);
});

test('following a link moves the focus to the new heading, and a narrow screen scrolls to the page', () => {
  const html = renderPage(buildModel({ dir: project() }));
  assert.match(html, /heading\.setAttribute\('tabindex','-1'\);heading\.focus\(\{preventScroll:true\}\)/);
  assert.match(html, /window\.innerWidth<=760/);
  assert.match(html, /<h1 class="brand"><a href="#overview">/);
  assert.match(html, /if\(e\.key!=='\/'/);
  assert.match(html, /<p class="sr" id="ccount" role="status" aria-live="polite"><\/p>/);
  assert.match(html, /<div class="mode" role="group" aria-label="Show every report"><button type="button" data-all="short">All short<\/button>/);
  assert.match(html, /@media \(pointer:coarse\)\{button\.chip,\.mode button\{min-height:40px\}\}/);
});

test('report text before the first section, code blocks and every table show on the page', () => {
  const d = project();
  const text = report({ change: 'a-api', date: '2026-11-30', categories: 'Fix' })
    .replace('# a-api title\n', '# a-api title\n\nA note above the sections.\n')
    .replace('Built a-api.', 'Built a-api.\n\n```\n## not a heading\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\nC | D\n--- | ---\n3 | 4');
  w(d, 'openspec/changes/a-api/report.md', text);
  const html = renderPage(buildModel({ dir: d }));
  const card = html.slice(html.indexOf('data-report="a-api"'), html.indexOf('data-report="2026-11-28'));
  assert.match(card, /<div class="rlead"><p>A note above the sections\.<\/p><\/div><dl>/);
  assert.match(card, /<pre><code>## not a heading<\/code><\/pre>/);
  assert.equal((card.match(/<div class="tablewrap"><table>/g) ?? []).length, 2);
  assert.doesNotMatch(card, /<dt>not a heading/);
});

// The page script runs without errors for every kind of anchor, on both page variants (a stub DOM: it catches a
// name clash or a missing function, not layout; found in the browser check: a `var view` hid the tab switcher).
test('the page script runs for every anchor, on the docs page and the reports-only page', () => {
  const stub = () => ({ classList: { toggle() {}, add() {}, contains: () => false }, getAttribute: () => '', setAttribute() {}, removeAttribute() {}, hasAttribute: () => false,
    addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], scrollIntoView() {}, hidden: false, value: '', parentElement: null, children: [] });
  for (const only of [false, true]) {
    const html = only ? renderPage({ title: 't', reportsOnly: true, reports: buildModel({ dir: project() }).reports }) : renderPage(buildModel({ dir: project() }));
    const js = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
    for (const hash of ['', '#reports', '#reports?cat=Fix&q=dry%20run', '#report/a-api', '#report/none', '#spec/skill-routing', '#foundations/x', '#tools', '#%E0%A4%A']) {
      const document = { querySelector: s => (only && /caps/.test(s) ? null : stub()), querySelectorAll: () => [], getElementById: () => stub(), addEventListener() {} };
      const window = { addEventListener() {}, scrollTo() {} };
      assert.doesNotThrow(() => new Function('document', 'window', 'location', js)(document, window, { hash }), `${only ? 'reports-only' : 'docs'} ${hash}`);
    }
  }
});

// 4.5 report.mjs build (spec: change-reports "Reports page without living docs")
test('No living docs: the reports-only page is built and knowledge/docs/ is never created', () => {
  const d = project({ docs: false });
  const r = spawnSync(process.execPath, [REPORT_CLI, 'build', '--dir', d], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /wrote knowledge\/reports\/index\.html: 2 reports \(no living docs here/);
  assert.equal(exists(d, 'knowledge/docs'), false);
  const html = fs.readFileSync(path.join(d, 'knowledge/reports/index.html'), 'utf8');
  assert.match(html, /data-report="2026-11-28-openspec-2-migration"/);
  assert.doesNotMatch(html, /data-tab="caps">|<div class="view caps/);
  assert.match(html, /<div class="view on" data-view="reports">/);
  assert.match(html, /<code>skill-routing<\/code>/);
  assert.ok(!/https?:\/\//.test(html), 'no URLs');
  assert.ok(!/<link\b|\bsrc=/.test(html), 'nothing loaded');
});

test('Living docs in use: keeping a report rebuilds the docs page with it in the Reports tab', () => {
  const d = project();
  const r = buildReports({ dir: d });
  assert.equal(path.relative(d, r.file).split(path.sep).join('/'), 'knowledge/docs/index.html');
  const html = fs.readFileSync(r.file, 'utf8');
  assert.match(html, /data-report="a-api"/);
  assert.match(html, /data-view="caps"/);
  assert.ok(!/https?:\/\//.test(html), 'no URLs');
  assert.equal(exists(d, 'knowledge/reports'), false);
});

test('Docs adopted after reports: the docs build removes the old reports page and says so', () => {
  const d = project({ docs: false });
  buildReports({ dir: d });
  assert.ok(exists(d, 'knowledge/reports/index.html'));
  w(d, 'knowledge/docs/skill-routing.md', '## Why\n');
  const r = build({ dir: d });
  assert.equal(r.removed, 'knowledge/reports/index.html');
  assert.equal(exists(d, 'knowledge/reports'), false);
  assert.match(fs.readFileSync(r.file, 'utf8'), /data-report="2026-11-28-openspec-2-migration"/);
  const cli = spawnSync(process.execPath, [REPORT_CLI, 'build', '--dir', d], { encoding: 'utf8' });
  assert.match(cli.stdout, /wrote knowledge\/docs\/index\.html: .*2 reports/);
  // A file of the user's at that path stays; only a page the kit wrote is removed.
  w(d, 'knowledge/reports/index.html', 'my own notes');
  const mine = spawnSync(process.execPath, [REPORT_CLI, 'build', '--dir', d], { encoding: 'utf8' });
  assert.doesNotMatch(mine.stdout, /removed/);
  assert.equal(fs.readFileSync(path.join(d, 'knowledge/reports/index.html'), 'utf8'), 'my own notes');
  w(d, 'knowledge/reports/index.html', '<html><head><meta name="kit-docs-archive" content=""></head></html>');
  const again = spawnSync(process.execPath, [REPORT_CLI, 'build', '--dir', d], { encoding: 'utf8' });
  assert.match(again.stdout, /removed knowledge\/reports\/index\.html: the reports are now in the docs page's Reports tab/);
});

test('a reports-only page older than the last archive is named by /kit:next', async () => {
  const { docsLine } = await import('../../plugins/kit/scripts/next.mjs');
  const { pageStatus, REPORTS_PAGE } = await import('../../plugins/kit/scripts/docs.mjs');
  const d = project({ docs: false });
  buildReports({ dir: d });
  assert.equal(docsLine(pageStatus(d), pageStatus(d, REPORTS_PAGE)), null);
  w(d, 'openspec/changes/archive/2026-12-02-later/proposal.md', '# P\n');
  assert.equal(docsLine(pageStatus(d), pageStatus(d, REPORTS_PAGE)), 'reports page is older than the last archive: ask /kit:report to rebuild the page');
});

// living-docs scenarios carried over by the "Docs page build" split (D13), now each with its own test
test('PRD file no longer there: the sub-feature shows the path and an unknown status', () => {
  const d = project();
  w(d, 'openspec/changes/archive/2026-11-28-openspec-2-migration/proposal.md', '# P\n\nPRD: knowledge/prds/old.md @ abc1234\n\n## Why\nMove to OpenSpec 2.\n');
  const html = renderPage(buildModel({ dir: d }));
  const page = html.slice(html.indexOf('data-page="spec:skill-routing"'));
  assert.match(page.slice(0, page.indexOf('</aside>')), /From PRD<\/h3><p>knowledge\/prds\/old\.md · unknown/);
});

test('No PRD named: the sub-feature shows no From PRD line', () => {
  const html = renderPage(buildModel({ dir: project() }));
  const page = html.slice(html.indexOf('data-page="spec:quality-gates"'));
  assert.doesNotMatch(page.slice(0, page.indexOf('</aside>')), /From PRD/);
});

test('the reports page is the same bytes for the same sources', () => {
  const d = project();
  assert.equal(renderPage(buildModel({ dir: d })), renderPage(buildModel({ dir: d })));
});

// 5.1 capability intro (spec: living-docs "Capability intro for a first-time reader")
test('parseNote reads the title and the intro sections; a note without them has no intro', () => {
  const n = parseNote('---\ntitle: Checks before closing a change\n---\n## In short\nShort.\n\n## You use it when\nBefore archive.\n\n## Key points\n- One\n- Two\n\n## How it works, roughly\nHow.\n');
  assert.deepEqual(n.intro, { title: 'Checks before closing a change', short: 'Short.', when: 'Before archive.', points: '- One\n- Two' });
  assert.equal(n.how, 'How.');
  assert.equal(parseNote('## Why\n- **R**: x\n').intro, null);
});

test('Note for a first-time reader: plain title with the spec name under it, then In short, You use it when, How it works, Key points', () => {
  const d = project();
  w(d, 'knowledge/docs/quality-gates.md', '---\ntitle: Checks before closing a change\n---\n## In short\nTests and reviews run before a change is archived.\n\n## You use it when\nA change is built.\n\n## How it works, roughly\nThe verify step writes a report.\n\n## Key points\n- Failing tests block.\n');
  const html = renderPage(buildModel({ dir: d }));
  const page = html.slice(html.indexOf('data-page="spec:quality-gates"'));
  const order = ['<h2>Checks before closing a change</h2>', '<p class="specname">quality-gates</p>', 'Tests and reviews run', 'You use it when', 'How it works, roughly', 'Key points', '<article class="req">'].map(s => page.indexOf(s));
  assert.ok(order.every(i => i >= 0), `all present: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(html, /data-path="quality-gates" data-name="checks before closing a change"[^>]*><a href="#spec\/quality-gates"><span class="nm">Checks before closing a change<small>quality-gates<\/small><\/span><\/a>/);
});

test('Note without an intro: the spec name is the title, as today', () => {
  const html = renderPage(buildModel({ dir: project() }));
  const page = html.slice(html.indexOf('data-page="spec:skill-routing"'));
  assert.match(page, /<h2>Skill routing<\/h2><p class="purpose">P\.<\/p>/);
  assert.doesNotMatch(page.slice(0, page.indexOf('</section>')), /class="specname"/);
  assert.match(html, /<a href="#spec\/skill-routing">Skill routing<\/a>/);
});

// 5.2 scan (spec: living-docs "Scan lists notes without an intro")
test('Note without a first-time-reader intro is listed by the scan', () => {
  const d = project();
  w(d, 'knowledge/docs/quality-gates.md', '---\ntitle: Checks before closing a change\n---\n## In short\nShort.\n');
  const s = scan({ dir: d });
  assert.deepEqual(s.notes.noIntro, ['skill-routing']);
  assert.deepEqual(s.notes.missing, []);
});
