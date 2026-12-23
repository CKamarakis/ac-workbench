// design-system D1-D8 (spec: design-system, build-readiness "Reuse ...", quality-gates "Design check at verify").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  topLevelKeys, componentsIn, components, shortlist, keptApart, check, status, reuse, reuseState, lookup, launcher, merges, designSource,
  MAX_ENTRY_LINES, IMPECCABLE_INSTALL, DECLINED,
} from '../../plugins/kit/scripts/design-system.mjs';
import { tmpDir } from '../../tools/test-root.mjs';

const w = (d, rel, t) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t); };
const SCRIPT = path.resolve('plugins/kit/scripts/design-system.mjs');
const cli = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { encoding: 'utf8' });

function project({ webui = true, impeccable = true, design = null, files = {} } = {}) {
  const d = tmpDir('kit-design-');
  w(d, '.claude/kit.json', JSON.stringify({ project_type: webui ? 'web-ui' : 'cli' }));
  if (impeccable) w(d, '.claude/skills/impeccable/SKILL.md', '# impeccable\n');
  if (design !== null) w(d, 'DESIGN.md', design);
  for (const [rel, text] of Object.entries(files)) w(d, rel, text);
  return d;
}

const TONE = `export function TonePicker({ value, onPick, label, withDefault, onEscape }: { value: string; onPick: (v: string) => void; label: string; withDefault?: boolean; onEscape?: () => void }) {
  return <div onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') move(e); }} />;
}\n`;
const GRID = `type Props = { value: string; onPick: (v: string) => void; label: string; withDefault?: boolean; columns: number };
export function ColorGrid(props: Props) { return null; }\n`;
const DATE = `import { useState } from 'react';
export function DatePicker({ day, onDay, locale }: { day: Date; onDay: (d: Date) => void; locale: string }) { return null; }\n`;
const TONE_ONLY_NAME = `export function TonePicker({ shade, onShade }: { shade: string; onShade: () => void }) { return null; }\n`;

const DESIGN = (components, kept = '') => `---
name: Test
---

# Design System: Test

## Overview

A calm app.

## Components

${components}
${kept ? `\n## Kept apart on purpose\n\n${kept}\n` : ''}`;

// ---------- parsing

test('design-system: props come from a destructured parameter, a named type, or an interface', () => {
  assert.deepEqual(topLevelKeys(' value, onPick = () => {}, label: name, ...rest '), ['value', 'onPick', 'label']);
  assert.deepEqual(topLevelKeys(' value: string; onPick?: (v: { a: number }) => void; readonly label: string '), ['value', 'onPick', 'label']);
  const [grid] = componentsIn('src/components/color-grid.tsx', GRID);
  assert.deepEqual(grid.props, ['value', 'onPick', 'label', 'withDefault', 'columns']);
  const [iface] = componentsIn('src/components/x.tsx', 'interface XProps { a: string; b: number }\nexport const Thing = ({ a, b }: XProps) => null;\n');
  assert.deepEqual(iface.props, ['a', 'b']);
});

test('design-system: ALL_CAPS exports are constants, not components, and tests are left out', () => {
  const d = project({ files: {
    'src/components/a.tsx': 'export const EMPTY_LIST = [];\nexport function Alpha({ x }: { x: number }) { return null; }\n',
    'src/components/a.test.tsx': 'export function AlphaTest() {}\n',
    'scripts/build.tsx': 'export function NotUi() {}\n',
  } });
  assert.deepEqual(components({ dir: d }).map(c => c.name), ['Alpha']);
});

// ---------- status (spec: First run writes or merges DESIGN.md)

test('design-system: Not a web-ui project - status says so', () => {
  const s = status({ dir: project({ webui: false }) });
  assert.equal(s.webUi, false);
  assert.match(s.why, /project_type: cli/);
});

test('design-system: Impeccable not installed - status gives the project install line, and lookup refuses', () => {
  const d = project({ impeccable: false });
  const s = status({ dir: d });
  assert.equal(s.impeccable, false);
  assert.equal(s.install, IMPECCABLE_INSTALL);
  assert.throws(() => lookup({ dir: d, term: 'button' }), /isn't installed.*--scope=project/);
});

test('build-readiness: No DESIGN.md - status says reuse first has nothing to read', () => {
  const s = status({ dir: project() });
  assert.equal(s.designMd, false);
  assert.equal(s.usable, false);
});

// ---------- check (spec: Component list with files, Stale file references)

test('design-system: Entry written - an entry with an @ reference names its file', () => {
  const d = project({ design: DESIGN('### Buttons\nMain actions.\nFile: `@src/components/ui/button.tsx`.\n'), files: { 'src/components/ui/button.tsx': 'export function Button() {}\n' } });
  const c = check({ dir: d });
  assert.deepEqual(c.entries.map(e => [e.heading, e.refs]), [['Buttons', ['src/components/ui/button.tsx']]]);
  assert.deepEqual(c.noFile, []);
  assert.deepEqual(c.stale, []);
  assert.equal(status({ dir: d }).usable, true);
});

test('design-system: Entry too long - an entry over 5 lines is reported by its heading', () => {
  const nine = Array.from({ length: 9 }, (_, i) => `Line ${i + 1} \`@src/a.tsx\``).join('\n');
  const c = check({ dir: project({ design: DESIGN(`### Buttons\n${nine}\n`), files: { 'src/a.tsx': '' } }) });
  assert.deepEqual(c.long, [{ heading: 'Buttons', lines: 9 }]);
  assert.ok(MAX_ENTRY_LINES === 5);
});

test('design-system: Entry without a file - an entry with no @ reference is reported', () => {
  const c = check({ dir: project({ design: DESIGN('### Buttons\nFile: `src/components/ui/button.tsx`.\n') }) });
  assert.deepEqual(c.noFile, ['Buttons']);
});

test('design-system: File lines lost after a refresh - every entry that lost its file line is named', () => {
  const entries = Array.from({ length: 6 }, (_, i) => `### Part ${i + 1}\nWhat it is for.\n`).join('\n');
  const c = check({ dir: project({ design: DESIGN(`### Kept\nStill here \`@src/k.tsx\`.\n\n${entries}`), files: { 'src/k.tsx': '' } }) });
  assert.equal(c.noFile.length, 6);
  assert.ok(!c.noFile.includes('Kept'));
});

test('design-system: Deleted file - a reference to a missing file is stale, with its entry', () => {
  const c = check({ dir: project({ design: DESIGN('### Inputs\nFields. `@src/components/ui/gone-input.tsx`\n') }) });
  assert.deepEqual(c.stale, [{ ref: 'src/components/ui/gone-input.tsx', entry: 'Inputs', source: 'kit' }]);
});

test('quality-gates: Stale reference - a file the change deleted shows as stale', () => {
  const d = project({ design: DESIGN('### Inputs\nFields. `@src/components/ui/input.tsx`\n'), files: { 'src/components/ui/input.tsx': '' } });
  assert.deepEqual(check({ dir: d }).stale, []);
  fs.rmSync(path.join(d, 'src/components/ui/input.tsx'));
  assert.equal(check({ dir: d }).stale[0].entry, 'Inputs');
});

test('quality-gates: No DESIGN.md - check says there is none and finds nothing', () => {
  const c = check({ dir: project() });
  assert.equal(c.exists, false);
  assert.deepEqual([c.stale, c.noFile], [[], []]);
});

test('design-system: Linter noise ignored - orphaned-tokens and missing-primary are dropped, broken-ref kept', () => {
  const d = project({ design: DESIGN('### Buttons\nMain. `@src/b.tsx`\n'), files: { 'src/b.tsx': '' } });
  w(d, 'node_modules/@google/design.md/package.json', JSON.stringify({ name: '@google/design.md', bin: { designmd: 'cli.js' } }));
  const findings = [
    ...Array.from({ length: 31 }, (_, i) => ({ severity: 'warning', rule: 'orphaned-tokens', message: `t${i}` })),
    { severity: 'warning', rule: 'missing-primary', message: 'No primary' },
  ];
  w(d, 'node_modules/@google/design.md/cli.js', `console.log(${JSON.stringify(JSON.stringify({ findings }))});\n`);
  const c = check({ dir: d });
  assert.equal(c.linter.ran, true);
  assert.equal(c.linter.ignored, 32);
  assert.deepEqual([c.linter.findings, c.stale], [[], []]);
  // A broken-ref from the linter is added as stale.
  w(d, 'node_modules/@google/design.md/cli.js', `console.log(${JSON.stringify(JSON.stringify({ findings: [{ severity: 'warning', rule: 'broken-ref', message: 'External reference `@src/old.tsx` does not exist.' }] }))});\n`);
  assert.deepEqual(check({ dir: d }).stale, [{ ref: 'src/old.tsx', entry: null, source: 'linter' }]);
});

// ---------- kept apart and shortlist (spec: Near-copy shortlist from code signals)

test('design-system: kept-apart lines are read by their file names', () => {
  const k = keptApart(DESIGN('### A\nx\n', '- **Pickers** (`color-picker.tsx`, `canvas/color-grid`): different jobs (user, 2026-12-19).'));
  assert.deepEqual(k[0].files, ['color-picker.tsx', 'canvas/color-grid']);
});

test('design-system: Shared props - two components in different folders sharing props make one group, with the props as the reason', () => {
  const d = project({ files: { 'src/components/plans/tone-picker.tsx': TONE, 'src/components/canvas/color-grid.tsx': GRID } });
  const s = shortlist({ dir: d });
  const g = s.groups.find(x => x.signal === 'shared props');
  assert.deepEqual(g.members.map(m => m.name).sort(), ['ColorGrid', 'TonePicker']);
  assert.match(g.why, /label, onPick, value, withDefault/);
});

test('design-system: Name alone - two pickers sharing no props, imports or key handling are not grouped', () => {
  const d = project({ files: { 'src/components/plans/date-picker.tsx': DATE, 'src/components/plans/tone-picker.tsx': TONE_ONLY_NAME } });
  assert.deepEqual(shortlist({ dir: d }).groups, []);
});

test('design-system: Popup props alone - components sharing only open-state or popup positioning props are not grouped', () => {
  const icon = 'export function ItemIcon({ item, open, onOpenChange }: { item: string; open: boolean; onOpenChange: (o: boolean) => void }) { return null; }\n';
  const menu = 'export function ItemMenu({ item, open, onOpenChange }: { item: string; open: boolean; onOpenChange: (o: boolean) => void }) { return null; }\n';
  const pop = n => `export function ${n}({ align, alignOffset, side, sideOffset, asChild }: { align?: string; alignOffset?: number; side?: string; sideOffset?: number; asChild?: boolean }) { return null; }\n`;
  const d = project({ files: { 'src/components/workspace/item-icon.tsx': icon, 'src/components/workspace/item-menu.tsx': menu, 'src/components/ui/popover.tsx': pop('PopoverContent'), 'src/components/ui/tooltip.tsx': pop('TooltipContent') } });
  assert.deepEqual(shortlist({ dir: d }).groups, []);
});

test('design-system: Popup props with other shared props - grouped on the other props', () => {
  const p = n => `export function ${n}({ anchor, editor, noteId, open, onOpenChange }: { anchor: string; editor: string; noteId: string; open: boolean; onOpenChange: (o: boolean) => void }) { return null; }\n`;
  const d = project({ files: { 'src/components/notes/embed-popover.tsx': p('EmbedPopover'), 'src/components/notes/link-popover.tsx': p('LinkPopover') } });
  const g = shortlist({ dir: d }).groups;
  assert.equal(g.length, 1);
  assert.match(g[0].why, /shared props: anchor, editor, noteId$/);
});

test('design-system: imports alone never link, and a parent passing props to a child it imports is not a copy', () => {
  const child = 'export function Card({ planId, card, labels, onMove }: { planId: string; card: string; labels: string[]; onMove: () => void }) { return null; }\n';
  const parent = "import { Card } from './card';\nexport function Board({ planId, card, labels, onMove }: { planId: string; card: string; labels: string[]; onMove: () => void }) { return null; }\n";
  const d = project({ files: { 'src/components/plans/card.tsx': child, 'src/components/plans/board.tsx': parent } });
  assert.deepEqual(shortlist({ dir: d }).groups, []);
});

test('design-system: Kept apart - a kept-apart pair is left out of the shortlist', () => {
  const files = { 'src/components/plans/tone-picker.tsx': TONE, 'src/components/canvas/color-grid.tsx': GRID };
  const design = DESIGN('### A\nx `@src/components/canvas/color-grid.tsx`\n', '- **Pickers** (`tone-picker.tsx`, `canvas/color-grid.tsx`): different jobs.');
  assert.deepEqual(shortlist({ dir: project({ files, design }) }).groups.filter(g => g.signal === 'shared props'), []);
});

test('design-system: groups never chain - A like B and B like C does not put A with C', () => {
  const comp = (name, props) => `export function ${name}({ ${props.join(', ')} }: any) { return null; }\n`;
  const d = project({ files: {
    'src/components/a.tsx': comp('Alpha', ['p1', 'p2', 'p3']),
    'src/components/b.tsx': comp('Beta', ['p1', 'p2', 'p3', 'q1', 'q2', 'q3']),
    'src/components/c.tsx': comp('Gamma', ['q1', 'q2', 'q3']),
  } });
  const groups = shortlist({ dir: d }).groups.map(g => g.members.map(m => m.name).sort());
  assert.ok(!groups.some(g => g.includes('Alpha') && g.includes('Gamma')), JSON.stringify(groups));
});

test('design-system: own arrow-key code in two files makes one group', () => {
  const keys = name => `export function ${name}() { return <div onKeyDown={e => e.key === 'ArrowLeft' || e.key === "ArrowRight"} />; }\n`;
  const d = project({ files: { 'src/components/a-bar.tsx': keys('ABar'), 'src/components/b-bar.tsx': keys('BBar') } });
  const g = shortlist({ dir: d }).groups.find(x => x.signal === 'own arrow-key code');
  assert.deepEqual(g.members.map(m => m.name), ['ABar', 'BBar']);
});

test('design-system: framework route files never link (Next.js error and page files)', () => {
  const route = 'export default function Error({ error, retry }: { error: Error; retry: () => void }) { return null; }\n';
  const d = project({ files: { 'src/app/error.tsx': route, 'src/app/settings/error.tsx': route } });
  assert.deepEqual(shortlist({ dir: d }).groups, []);
});

test('quality-gates: New near-copy - only groups touching the change\'s files are listed', () => {
  const d = project({ files: {
    'src/components/plans/tone-picker.tsx': TONE, 'src/components/canvas/color-grid.tsx': GRID,
    'src/components/x/one.tsx': 'export function One({ a1, a2, a3 }: any) { return null; }\n',
    'src/components/y/two.tsx': 'export function Two({ a1, a2, a3 }: any) { return null; }\n',
  } });
  const s = shortlist({ dir: d, files: ['src/components/canvas/color-grid.tsx'] });
  assert.equal(s.groups.length, 1);
  assert.ok(s.groups[0].members.some(m => m.name === 'TonePicker'));
});

// ---------- reuse (spec: build-readiness)

function withChange(design = '# Design\n\n## Decisions\n\n- D1 x\n\n## Safeguards\n\nreach low\n') {
  const d = project();
  w(d, 'openspec/changes/label-colour/proposal.md', '# P\n');
  w(d, 'openspec/changes/label-colour/design.md', design);
  return d;
}

test('build-readiness: Answers written - the Reuse section goes before Safeguards and a second run replaces it', () => {
  const d = withChange();
  reuse({ dir: d, change: 'label-colour', text: '- Color choice `@src/components/canvas/color-grid.tsx`: use' });
  let t = fs.readFileSync(path.join(d, 'openspec/changes/label-colour/design.md'), 'utf8');
  assert.match(t, /## Reuse\n\n- Color choice `@src\/components\/canvas\/color-grid\.tsx`: use\n\n## Safeguards/);
  reuse({ dir: d, change: 'label-colour', text: '- Title editing `@src/components/workspace/title-input.tsx`: extend' });
  t = fs.readFileSync(path.join(d, 'openspec/changes/label-colour/design.md'), 'utf8');
  assert.equal(t.match(/## Reuse/g).length, 1);
  assert.match(t, /title-input/);
  assert.doesNotMatch(t, /color-grid/);
  assert.match(t, /## Safeguards\n\nreach low/);
});

test('build-readiness: Near-copy accepted - the Reuse section keeps both names and the reason', () => {
  const d = withChange('# Design\n');
  reuse({ dir: d, change: 'label-colour', text: '- Accepted near-copy: `label-swatch.tsx` next to `color-grid.tsx`, a different job (user)' });
  assert.match(reuseState({ dir: d, change: 'label-colour' }).text, /label-swatch.*color-grid.*different job/);
});

test('build-readiness: Declined - a declined first run is written once and read back', () => {
  const d = withChange();
  reuse({ dir: d, change: 'label-colour', declined: true, date: '2026-12-19' });
  const s = reuseState({ dir: d, change: 'label-colour' });
  assert.equal(s.declined, true);
  assert.equal(s.text, `${DECLINED} (2026-12-19).`);
});

test('build-readiness: reuse refuses a change without design.md', () => {
  const d = project();
  w(d, 'openspec/changes/no-design/proposal.md', '# P\n');
  assert.throws(() => reuse({ dir: d, change: 'no-design', text: 'x' }), /design\.md doesn't exist/);
});

// ---------- lookup

test('design-system: lookup runs the launcher and passes its output through', () => {
  const d = project();
  w(d, '.claude/skills/impeccable/scripts/impeccable', '#!/bin/sh\n');
  w(d, '.claude/skills/impeccable/scripts/impeccable.cmd', '@echo off\n');
  const calls = [];
  // On Windows the command is one string with no argument list, so the options come second.
  const run = (cmd, args, opts) => { if (!Array.isArray(args)) { opts = args; args = null; } calls.push({ cmd, args, opts }); return { status: 0, stdout: 'Color choice (component): File ... (DESIGN.md:255)\n' }; };
  const r = lookup({ dir: d, term: 'picker', run, platform: 'linux' });
  assert.match(r.output, /Color choice/);
  assert.deepEqual(calls[0].args, ['design-lookup', 'picker']);
  const win = lookup({ dir: d, term: 'colour picker', run, platform: 'win32' });
  assert.match(calls[1].cmd, /impeccable\.cmd" design-lookup "colour picker"$/);
  assert.equal(calls[1].opts.shell, true);
  assert.ok(win.output);
  assert.ok(launcher(d, 'win32').endsWith('impeccable.cmd'));
});

test('design-system: lookup refuses a term with shell characters', () => {
  const d = project();
  w(d, '.claude/skills/impeccable/scripts/impeccable.cmd', '@echo off\n');
  assert.throws(() => lookup({ dir: d, term: 'x" & del *', run: () => ({}), platform: 'win32' }), /may only hold/);
});

// ---------- CLI

test('design-system: the CLI prints status, the shortlist and check, and errors on an unknown command', () => {
  const d = project({ files: { 'src/components/plans/tone-picker.tsx': TONE, 'src/components/canvas/color-grid.tsx': GRID } });
  assert.match(cli('status', '--dir', d).stdout, /web-ui: yes/);
  assert.match(cli('shortlist', '--dir', d).stdout, /candidate group/);
  assert.match(cli('check', '--dir', d).stdout, /no DESIGN\.md/);
  const bad = cli('nope', '--dir', d);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /usage: design-system\.mjs/);
});

// ---------- planned merges (build-readiness "Component due to merge")

test('build-readiness: Component due to merge - merges finds the open design-system loose end that names the file', () => {
  const d = project();
  const le = path.resolve('plugins/kit/scripts/loose-ends.mjs');
  const add = (text, tags) => spawnSync(process.execPath, [le, 'add', '--dir', d, '--kind', 'cleanup', '--origin', 'review', '--tags', tags, '--text', text], { encoding: 'utf8' });
  add('Merge ColorGrid, TonePicker (src/components/canvas/color-grid.tsx, src/components/plans/tone-picker.tsx) into ColorGrid: variant', 'design-system');
  add('Tidy src/components/plans/tone-picker.tsx imports', 'other');
  const found = merges({ dir: d, files: ['src/components/plans/tone-picker.tsx'] });
  assert.equal(found.length, 1);
  assert.match(found[0].text, /into ColorGrid/);
  assert.deepEqual(found[0].files, ['src/components/canvas/color-grid.tsx', 'src/components/plans/tone-picker.tsx']);
  assert.deepEqual(merges({ dir: d, files: ['plans/tone-picker'] }).map(i => i.id), [found[0].id]);
  assert.deepEqual(merges({ dir: d, files: ['src/components/ui/popover.tsx'] }), []);
  assert.throws(() => merges({ dir: d, files: [] }), /--files is required/);
});

test('build-readiness: a closed merge is no longer named', () => {
  const d = project();
  const le = path.resolve('plugins/kit/scripts/loose-ends.mjs');
  const run = (...a) => spawnSync(process.execPath, [le, ...a, '--dir', d], { encoding: 'utf8' });
  run('add', '--kind', 'cleanup', '--origin', 'review', '--tags', 'design-system', '--text', 'Merge A, B (src/a.tsx, src/b.tsx) into A: variant');
  assert.equal(merges({ dir: d, files: ['src/b.tsx'] }).length, 1);
  const r = run('done', '--id', 'L1', '--reason', 'merged');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(merges({ dir: d, files: ['src/b.tsx'] }), []);
});

// ---------- review fixes (verify 2026-12-19)

test('design-system: Answered group not asked again - a pair named in an open design-system merge is left out', () => {
  const d = project({ files: { 'src/components/plans/tone-picker.tsx': TONE, 'src/components/canvas/color-grid.tsx': GRID } });
  assert.equal(shortlist({ dir: d }).groups.filter(g => g.signal === 'shared props').length, 1);
  spawnSync(process.execPath, [path.resolve('plugins/kit/scripts/loose-ends.mjs'), 'add', '--dir', d, '--kind', 'cleanup', '--origin', 'review', '--tags', 'design-system',
    '--text', 'Merge ColorGrid, TonePicker (`@src/components/canvas/color-grid.tsx`, `@src/components/plans/tone-picker.tsx`) into ColorGrid: variant'], { encoding: 'utf8' });
  assert.deepEqual(shortlist({ dir: d }).groups, []);
  // The @ form DESIGN.md uses is read too (merges).
  assert.equal(merges({ dir: d, files: ['src/components/plans/tone-picker.tsx'] }).length, 1);
});

test('design-system: Kept apart - an arrow-key group never holds a kept-apart pair', () => {
  const keys = name => `export function ${name}() { return <div onKeyDown={e => e.key === 'ArrowLeft' || e.key === 'ArrowRight'} />; }\n`;
  const design = DESIGN('### A\nx `@src/components/a-bar.tsx`\n', '- **Bars** (`a-bar.tsx`, `b-bar.tsx`): different jobs.');
  const d = project({ design, files: { 'src/components/a-bar.tsx': keys('ABar'), 'src/components/b-bar.tsx': keys('BBar'), 'src/components/c-bar.tsx': keys('CBar') } });
  const groups = shortlist({ dir: d }).groups.filter(g => g.signal === 'own arrow-key code').map(g => g.members.map(m => m.name));
  assert.ok(groups.every(g => !(g.includes('ABar') && g.includes('BBar'))), JSON.stringify(groups));
  assert.ok(groups.some(g => g.includes('CBar')));
});

test('design-system: a relative import means the file next to it, not every file with that name', () => {
  const comp = (name, imp = '') => `${imp}export function ${name}({ planId, title, onRename, maxLength }: any) { return null; }\n`;
  const d = project({ files: {
    'src/components/plans/plan-card.tsx': comp('PlanCard', "import { Header } from './header';\n"),
    'src/components/plans/header.tsx': 'export function Header() { return null; }\n',
    'src/components/notes/header.tsx': comp('NoteHeader'),
  } });
  const g = shortlist({ dir: d }).groups.find(x => x.signal === 'shared props');
  assert.deepEqual(g?.members.map(m => m.name).sort(), ['NoteHeader', 'PlanCard']);
});

test('design-system: typed forwardRef and export lists still give the props', () => {
  const [field] = componentsIn('src/components/ui/field.tsx', 'type FieldProps = { label: string; hint: string };\nexport const Field = React.forwardRef<HTMLInputElement, FieldProps>((props, ref) => null);\n');
  assert.deepEqual(field.props, ['label', 'hint']);
  const list = componentsIn('src/components/ui/button.tsx', 'function Button({ variant, size }: { variant: string; size: string }) { return null; }\nconst buttonVariants = 1;\nexport { Button, buttonVariants };\n');
  assert.deepEqual(list.map(c => [c.name, c.props]), [['Button', ['variant', 'size']]]);
});

test('design-system: an npm package in a code span is not a file reference', () => {
  const c = check({ dir: project({ design: DESIGN('### Popover\nBuilt on `@radix-ui/react-popover`. `@src/components/ui/popover.tsx`\n'), files: { 'src/components/ui/popover.tsx': '' } }) });
  assert.deepEqual(c.stale, []);
  assert.deepEqual(c.entries[0].refs, ['src/components/ui/popover.tsx']);
});

test('build-readiness: reuse-state on a change with no design.md yet says so and doesn\'t stop ready', () => {
  const d = project();
  w(d, 'openspec/changes/early/proposal.md', '# P\n');
  assert.deepEqual(reuseState({ dir: d, change: 'early' }), { change: 'early', section: false, declined: false, noDesign: true });
  assert.match(cli('reuse-state', '--dir', d, '--change', 'early').stdout, /no design\.md yet/);
});

// ---------- Vue and Svelte (loose end from verify 2026-12-19)

test('design-system: Vue and Svelte files are one component each, with their props', () => {
  const props = rel => componentsIn(rel.split(' ')[0], rel.slice(rel.indexOf(' ') + 1));
  assert.deepEqual(props('src/components/tone-picker.vue <script setup lang="ts">\nconst p = defineProps<{ value: string; onPick?: () => void; label: string }>();\n</script>\n<template><div /></template>')
    .map(c => [c.name, c.props]), [['TonePicker', ['value', 'onPick', 'label']]]);
  assert.deepEqual(props('src/components/color-grid.vue <script setup lang="ts">\ninterface Props { value: string; columns: number }\ndefineProps<Props>()\n</script>')[0].props, ['value', 'columns']);
  assert.deepEqual(props("src/components/a.vue <script>\nexport default { props: ['value', 'label'] }\n</script>")[0].props, ['value', 'label']);
  assert.deepEqual(props('src/components/b.vue <script setup>\ndefineProps({ value: String, label: { type: String, required: true } })\n</script>')[0].props, ['value', 'label']);
  assert.deepEqual(props('src/lib/Picker.svelte <script lang="ts">\n  let { value, onpick, label = "Colour", ...rest } = $props();\n</script>\n<div onkeydown={e => e.key === "ArrowLeft" || e.key === "ArrowRight"}></div>')
    .map(c => [c.name, c.props, c.arrowKeys]), [['Picker', ['value', 'onpick', 'label'], true]]);
  assert.deepEqual(props('src/lib/title_input.svelte <script>\n  export let value;\n  export let maxLength = 80;\n</script>')
    .map(c => [c.name, c.props]), [['TitleInput', ['value', 'maxLength']]]);
});

test('design-system: Shared props - a Vue and a Svelte near-copy are grouped, and SvelteKit route files are not', () => {
  const d = project({ files: {
    'src/components/plans/tone-picker.vue': '<script setup lang="ts">\ndefineProps<{ value: string; onPick: () => void; label: string; withDefault: boolean }>()\n</script>\n',
    'src/lib/canvas/ColorGrid.svelte': '<script>\n  let { value, onPick, label, columns } = $props();\n</script>\n',
    'src/routes/+page.svelte': '<script>\n  let { value, onPick, label, data } = $props();\n</script>\n',
  } });
  const g = shortlist({ dir: d }).groups.filter(x => x.signal === 'shared props');
  assert.deepEqual(g.map(x => x.members.map(m => m.name).sort()), [['ColorGrid', 'TonePicker']]);
});

// ---------- component-page (spec: design-system "Stories matched with DESIGN.md", "Second run adds only missing stories";
// quality-gates "Components registered at verify"; build-readiness "New components named at ready")
import { stories, registered, reuseAnswers, localOnPurpose, LOCAL_HEADING } from '../../plugins/kit/scripts/design-system.mjs';

const ENTRIES = '### Buttons\nMain actions.\n`@src/components/ui/button.tsx`\n\n### Tabs\nSwitch views.\n`@src/components/ui/tabs.tsx`\n';
const story = name => `import { designSection } from '../../../.storybook/design-md';\nexport default { title: 'Design system/${name}', parameters: { docs: { description: { component: designSection('${name}') } } } };\n`;

test('design-system: Stories matched with DESIGN.md - Gaps listed (missing entry, story asking for a missing section)', () => {
  const d = project({ design: DESIGN(ENTRIES), files: {
    '.storybook/main.ts': 'export default {};\n',
    'src/components/ui/button.stories.tsx': story('Buttons'),
    'src/components/ui/toast.stories.tsx': story('Toasts'),
    'node_modules/x/y.stories.tsx': story('Ignored'),
  } });
  const s = stories({ dir: d });
  assert.equal(s.present, true);
  assert.deepEqual(s.missing, ['Tabs']);
  assert.deepEqual(s.unknown, [{ file: 'src/components/ui/toast.stories.tsx', name: 'Toasts' }]);
  assert.deepEqual(s.entries.find(e => e.heading === 'Buttons').stories, ['src/components/ui/button.stories.tsx']);
});

test('design-system: Second run - New entry is missing, Entry removed shows as unknown, no page means present false', () => {
  const d = project({ design: DESIGN(ENTRIES + '\n### Due badge\nDates.\n`@src/components/due.tsx`\n'), files: {
    'src/components/ui/button.stories.tsx': story('Buttons'),
    'src/components/ui/tabs.stories.tsx': story('tabs'),
  } });
  const s = stories({ dir: d });
  assert.equal(s.present, false, 'no .storybook/main.*');
  assert.deepEqual(s.missing, ['Due badge'], 'heading match ignores case');
  fs.writeFileSync(path.join(d, 'DESIGN.md'), DESIGN('### Buttons\nMain actions.\n`@src/components/ui/button.tsx`\n'));
  assert.deepEqual(stories({ dir: d }).unknown, [{ file: 'src/components/ui/tabs.stories.tsx', name: 'tabs' }]);
});

const CHIP = 'export function Chip({ label }: { label: string }) { return null; }\n';
const SEG = 'export function SegmentedControl({ value }: { value: string }) { return null; }\n';
const BUTTON = 'export function Button({ variant }: { variant: string }) { return null; }\n';

function changeProject(reuseText = null, local = '') {
  const design = DESIGN(ENTRIES) + (local ? `\n## ${'Local on purpose'}\n\n${local}\n` : '');
  const d = project({ design, files: { 'src/components/ui/button.tsx': BUTTON, 'src/components/ui/chip.tsx': CHIP, 'src/components/ui/segmented-control.tsx': SEG, 'src/components/plans/plan-row.tsx': 'export function PlanRow() { return null; }\n' } });
  w(d, 'openspec/changes/add-chip/proposal.md', '# P\n');
  w(d, 'openspec/changes/add-chip/design.md', '# Design\n\n## Decisions\n\n- x\n');
  if (reuseText) reuse({ dir: d, change: 'add-chip', text: reuseText });
  return d;
}

test('quality-gates: Components registered at verify - Unplanned new component is new, a registered one is registered', () => {
  const d = changeProject();
  const r = registered({ dir: d, change: 'add-chip', files: ['src/components/ui/chip.tsx', 'src/components/ui/button.tsx', 'src/lib/util.ts'] });
  assert.deepEqual(r.components.map(c => [c.name, c.state]), [['Chip', 'new'], ['Button', 'registered']]);
  assert.equal(r.components.find(c => c.name === 'Button').entry, 'Buttons');
  assert.deepEqual(r.pending, []);
});

test('quality-gates: Components registered at verify - Kept local is not asked again', () => {
  const d = changeProject(null, '- **Plan row** (`src/components/plans/plan-row.tsx`): one screen only (user, 2026-12-21).');
  const r = registered({ dir: d, change: 'add-chip', files: ['src/components/plans/plan-row.tsx'] });
  assert.deepEqual(r.components.map(c => [c.name, c.state]), [['PlanRow', 'local']]);
  assert.deepEqual(localOnPurpose(fs.readFileSync(path.join(d, 'DESIGN.md'), 'utf8')).map(l => l.files), [['src/components/plans/plan-row.tsx']]);
  assert.equal(check({ dir: d }).local.length, 1, 'check reads the Local on purpose section');
  assert.equal(LOCAL_HEADING, 'Local on purpose');
});

test('quality-gates: Components registered at verify - Confirmed at ready but not registered is pending', () => {
  const d = changeProject('- Segmented control `@src/components/ui/segmented-control.tsx`: register\n- Plan row `@src/components/plans/plan-row.tsx`: local\n- Buttons `@src/components/ui/button.tsx`: use');
  const r = registered({ dir: d, change: 'add-chip', files: [] });
  assert.deepEqual(r.pending, [{ name: 'Segmented control', file: 'src/components/ui/segmented-control.tsx' }]);
  const local = registered({ dir: d, change: 'add-chip', files: ['src/components/plans/plan-row.tsx'] });
  assert.equal(local.components[0].state, 'local', 'a local answer at ready counts as local');
});

test('build-readiness: New components named at ready - New component confirmed and One-off screen part are written and read back', () => {
  const d = changeProject('- Segmented control `@src/components/ui/segmented-control.tsx`: register\n- Plan row `@src/components/plans/plan-row.tsx`: local');
  const text = reuseState({ dir: d, change: 'add-chip' }).text;
  assert.deepEqual(reuseAnswers(text), [
    { name: 'Segmented control', file: 'src/components/ui/segmented-control.tsx', answer: 'register' },
    { name: 'Plan row', file: 'src/components/plans/plan-row.tsx', answer: 'local' },
  ]);
  assert.deepEqual(reuseAnswers('- Accepted near-copy: `a.tsx` next to `b.tsx`, a different job (user)'), [], 'near-copy lines are not answers');
});

test('design-system: stories and registered on the CLI', () => {
  const d = changeProject();
  const s = cli('stories', '--dir', d);
  assert.equal(s.status, 0, s.stderr);
  assert.match(s.stdout, /no component page/);
  assert.match(s.stdout, /no story: Buttons, Tabs/);
  const r = cli('registered', '--dir', d, '--change', 'add-chip', '--files', 'src/components/ui/chip.tsx');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Chip\s+src\/components\/ui\/chip\.tsx\s+new/);
});

// ---------- component-page templates (design D2, D4; spec: design-system "Descriptions read from DESIGN.md")
import { sectionOf, missingNote, fullText } from '../../plugins/kit/templates/storybook/design-md-section.ts';
import { pageFiles, PAGE_FILES } from '../../plugins/kit/scripts/design-system.mjs';

const MD = '---\nname: T\n---\n\n## Colors\n\n### Primary\nYellow.\n\n## Components\n\n### Buttons\nCompact and confident.\n`@src/components/ui/button.tsx`\n- **Primary:** yellow\n\n### Tabs\nSwitch views.\n\n## Do\'s and Don\'ts\n\nx\n';

test('design-system: Descriptions read from DESIGN.md - Description shown, DESIGN.md edited, Heading renamed', () => {
  assert.equal(sectionOf(MD, 'Buttons'), 'Compact and confident.\n`@src/components/ui/button.tsx`\n- **Primary:** yellow');
  assert.equal(sectionOf(MD, 'tabs'), 'Switch views.', 'case ignored, stops at the next ## heading');
  assert.equal(sectionOf(MD.replace(/\n/g, '\r\n'), 'Tabs'), 'Switch views.', 'CRLF files');
  assert.equal(sectionOf(MD.replace('Compact and confident.', 'Small and sure.'), 'Buttons').split('\n')[0], 'Small and sure.');
  assert.equal(sectionOf(MD.replace('### Buttons', '### Actions'), 'Buttons'), missingNote('Buttons'), 'renamed: a note, no throw');
  assert.equal(sectionOf(MD, 'Primary'), missingNote('Primary'), 'only entries under ## Components count');
  assert.equal(sectionOf('# nothing\n', 'Buttons'), missingNote('Buttons'));
});

test('design-system: Compacted DESIGN.md on the page - the section comes from the full file, not a missing-section note', () => {
  const map = '---\nname: T\n---\n\n<!-- impeccable:design-map -->\nComponents (2): Buttons, Tabs\n';
  const full = { '../.impeccable/design-full.md': MD };
  assert.equal(sectionOf(fullText(map, full), 'Buttons').split('\n')[0], 'Compact and confident.');
  assert.equal(fullText(MD, full), MD, 'a DESIGN.md that is not a map is used as it is');
  assert.equal(fullText(map, {}), map, 'a map without its full file: the map, so the page still builds with notes');
});

test('design-system: page-files copies the templates into .storybook, fills the font, never overwrites', () => {
  const d = project({ design: MD });
  const r = pageFiles({ dir: d, font: 'General Sans' });
  assert.deepEqual(r.written.sort(), PAGE_FILES.map(f => `.storybook/${f}`).sort());
  assert.match(fs.readFileSync(path.join(d, '.storybook/font-check.stories.tsx'), 'utf8'), /const APP_FONTS = \{ text: 'General Sans', heading: 'General Sans' \};/);
  assert.match(fs.readFileSync(path.join(d, '.storybook/design-md.ts'), 'utf8'), /import\.meta\.glob<string>\('\.\.\/DESIGN\.md'[\s\S]*import\.meta\.glob<string>\('\.\.\/\.impeccable\/design-full\.md'/);
  fs.writeFileSync(path.join(d, '.storybook/design-md.ts'), '// mine\n');
  const again = pageFiles({ dir: d, font: 'Other' });
  assert.deepEqual(again.written, []);
  assert.equal(again.kept.length, PAGE_FILES.length);
  assert.equal(fs.readFileSync(path.join(d, '.storybook/design-md.ts'), 'utf8'), '// mine\n');
  assert.equal(pageFiles({ dir: project(), font: "a'b" }).fontRefused, true, 'a quote is refused, the files are still copied');
});

// ---------- group 1 review fixes (tests first)
test('review fix: .stories.ts files are read, names with quotes match, gone stories worded as removed or renamed', () => {
  const d = project({ design: DESIGN("### Buttons\nMain.\n`@src/components/ui/button.tsx`\n\n### Kid's card\nCards.\n`@src/components/kid-card.tsx`\n"), files: {
    'src/components/ui/button.stories.ts': story('Buttons'),
    'src/components/kid-card.stories.tsx': `export default { parameters: { docs: { description: { component: designSection("Kid's card") } } } };\n`,
    'src/stories/old.stories.tsx': story('Due badge'),
  } });
  const s = stories({ dir: d });
  assert.deepEqual(s.missing, []);
  assert.deepEqual(s.unknown.map(u => u.name), ['Due badge']);
  const out = cli('stories', '--dir', d).stdout;
  assert.match(out, /no DESIGN\.md entry \(removed or renamed\): src\/stories\/old\.stories\.tsx \(Due badge\)/);
});

test('review fix: route files are not library components, local answers from ready are listed to record, nameless and backslash Reuse lines count', () => {
  const d = changeProject('- `@src/components/ui/segmented-control.tsx`: register\n- Plan row `@src\\components\\plans\\plan-row.tsx`: local');
  w(d, 'app/page.tsx', 'export default function Page() { return null; }\n');
  w(d, 'app/layout.tsx', 'export default function RootLayout({ children }) { return children; }\n');
  const r = registered({ dir: d, change: 'add-chip', files: ['app/page.tsx', 'app/layout.tsx', 'src/components/plans/plan-row.tsx'] });
  assert.deepEqual(r.components.map(c => [c.name, c.state]), [['PlanRow', 'local']]);
  assert.deepEqual(r.pending, [{ name: 'segmented-control', file: 'src/components/ui/segmented-control.tsx' }]);
  assert.deepEqual(r.toRecord, [{ name: 'Plan row', file: 'src/components/plans/plan-row.tsx' }], 'ready local answers not yet in DESIGN.md');
  fs.appendFileSync(path.join(d, 'DESIGN.md'), '\n## Local on purpose\n\n- **Plan row** (`src/components/plans/plan-row.tsx`): one screen (user, 2026-12-21).\n');
  assert.deepEqual(registered({ dir: d, change: 'add-chip', files: [] }).toRecord, []);
});

test('review fix: an empty section gets its own note, the font is trimmed', () => {
  assert.equal(sectionOf('## Components\n\n### Buttons\n\n### Tabs\nx\n', 'Buttons'), 'DESIGN.md section "Buttons" is empty.');
  const d = project({ design: MD });
  pageFiles({ dir: d, font: '  Inter ' });
  assert.match(fs.readFileSync(path.join(d, '.storybook/font-check.stories.tsx'), 'utf8'), /const APP_FONTS = \{ text: 'Inter', heading: 'Inter' \};/);
});

// ---------- trial fixes (component-page 4.2)
import { stubServerActions } from '../../plugins/kit/templates/storybook/server-action-stubs.ts';
import { storyReport } from '../../plugins/kit/scripts/design-system.mjs';

test('trial fix: server action files become stubs that throw, other files are left alone', () => {
  const src = `// actions\n'use server';\nimport { db } from '@/db';\nexport async function saveNote(id) { return db.x(id); }\nexport const removeNote = async () => {};\n`;
  const out = stubServerActions(src, '/app/src/lib/actions.ts');
  assert.match(out, /export async function saveNote\(\) \{ throw new Error\('saveNote is a server action/);
  assert.match(out, /export async function removeNote\(\)/);
  assert.doesNotMatch(out, /@\/db/);
  assert.equal(stubServerActions(`'use client';\nexport function A() {}`, '/app/src/a.tsx'), null);
  assert.equal(stubServerActions(src, '/app/node_modules/x/actions.js'), null);
  assert.equal(stubServerActions(src, '/app/src/styles.css'), null);
  assert.equal(stubServerActions(`"use server"\n`, '/app/src/empty.ts'), 'export {};');
});

test('trial fix: story-report lists failing stories and accessibility warnings by story', () => {
  const d = tmpDir('kit-story-report-');
  const a11y = (id, violations, status = 'warning') => ({ type: 'a11y', status, result: { violations: violations.map(([vid, impact, help]) => ({ id: vid, impact, help, nodes: [{}] })) } });
  const json = { testResults: [{ name: 'C:/app/src/ui/button.stories.tsx', assertionResults: [
    { title: 'Primary', status: 'passed', meta: { storyId: 'design-system-buttons--primary', reports: [a11y('x', [])] } },
    { title: 'Destructive', status: 'passed', meta: { storyId: 'design-system-buttons--destructive', reports: [a11y('x', [['color-contrast', 'serious', 'Elements must meet minimum color contrast ratio thresholds']])] } },
  ] }, { name: 'C:/app/.storybook/font-check.stories.tsx', assertionResults: [
    { title: 'App Font', status: 'failed', failureMessages: ['AssertionError: the page shows "Noto Sans", the app uses "General Sans"\n    at x'], meta: { storyId: 'design-system-font-check--app-font' } },
  ] }] };
  fs.writeFileSync(path.join(d, 'r.json'), JSON.stringify(json));
  const r = storyReport({ file: path.join(d, 'r.json') });
  assert.equal(r.tests, 3);
  assert.deepEqual(r.failed, [{ story: 'design-system-font-check--app-font', message: 'AssertionError: the page shows "Noto Sans", the app uses "General Sans"' }]);
  assert.deepEqual(r.warnings, [{ story: 'design-system-buttons--destructive', rule: 'color-contrast', impact: 'serious', help: 'Elements must meet minimum color contrast ratio thresholds', where: '', detail: '', elements: 1 }]);
  const out = cli('story-report', '--file', path.join(d, 'r.json')).stdout;
  assert.match(out, /3 story tests, 1 failed, 1 accessibility warning/);
  assert.match(out, /warning: design-system-buttons--destructive: color-contrast \(serious\)/);
});

test('trial fix: check counts words without the frontmatter in a file with Windows line endings', () => {
  const lf = DESIGN('### Buttons\nMain.\n`@src/ui/button.tsx`\n');
  const a = check({ dir: project({ design: lf }) }).words;
  const b = check({ dir: project({ design: lf.replace(/\n/g, '\r\n') }) }).words;
  assert.equal(b, a);
});

test('trial fix: story-report names the element and the detail of each warning', () => {
  const d = tmpDir('kit-story-report-');
  const node = { target: ['.group\\/button'], failureSummary: 'Fix any of the following:\n  Element has insufficient color contrast of 4 (foreground color: #d92d20, background color: #f8e6e3). Expected contrast ratio of 4.5:1' };
  fs.writeFileSync(path.join(d, 'r.json'), JSON.stringify({ testResults: [{ name: 'b.stories.tsx', assertionResults: [{ title: 'Destructive', status: 'passed',
    meta: { storyId: 'design-system-buttons--destructive', reports: [{ type: 'a11y', result: { violations: [{ id: 'color-contrast', impact: 'serious', help: 'Low contrast', nodes: [node, node] }] } }] } }] }] }));
  const [w] = storyReport({ file: path.join(d, 'r.json') }).warnings;
  assert.equal(w.where, '.group\\/button');
  assert.equal(w.detail, 'Element has insufficient color contrast of 4 (foreground color: #d92d20, background color: #f8e6e3). Expected contrast ratio of 4.5:1');
  assert.equal(w.elements, 2);
  assert.match(cli('story-report', '--file', path.join(d, 'r.json')).stdout, /at \.group\\\/button \(2 elements\): Element has insufficient color contrast of 4/);
});

// ---------- verify fixes (component-page verify round 1)
test('verify fix C1 V2 X1: page-files copies every file even when the font is refused, and takes Unicode names', () => {
  const d = project({ design: MD });
  const r = pageFiles({ dir: d, font: "Kid's \"Sans\"" });
  assert.equal(r.written.length, PAGE_FILES.length);
  assert.equal(r.fontRefused, true);
  assert.match(fs.readFileSync(path.join(d, '.storybook/font-check.stories.tsx'), 'utf8'), /text: '__APP_FONT__'/);
  const e = project({ design: MD });
  assert.equal(pageFiles({ dir: e, font: 'Söhne' }).fontRefused, false);
  assert.match(fs.readFileSync(path.join(e, '.storybook/font-check.stories.tsx'), 'utf8'), /text: 'Söhne', heading: 'Söhne'/);
  const f = project({ design: MD });
  pageFiles({ dir: f });
  assert.match(fs.readFileSync(path.join(f, '.storybook/font-check.stories.tsx'), 'utf8'), /text: '__APP_FONT__', heading: '__APP_FONT__'/);
});

test('verify fix V4: the font check covers the heading font, given or the same as the text font', () => {
  const d = project({ design: MD });
  pageFiles({ dir: d, font: 'General Sans', headingFont: 'Cabinet Grotesk' });
  const t = fs.readFileSync(path.join(d, '.storybook/font-check.stories.tsx'), 'utf8');
  assert.match(t, /const APP_FONTS = \{ text: 'General Sans', heading: 'Cabinet Grotesk' \};/);
  assert.match(t, /<h1 data-testid="heading-sample">/);
});

test('verify fix C2 X2: stubs cover default exports, export lists with as, and overloads once; types are skipped', () => {
  const src = `'use server';\nexport function f(a: string): void;\nexport function f(a: number): void;\nexport function f(a: any) {}\nasync function save() {}\nconst drop = 1;\nexport { save, drop as remove };\nexport type T = string;\nexport interface I { a: string }\nexport default async function main() {}\n`;
  const out = stubServerActions(src, '/app/src/actions.ts');
  assert.equal((out.match(/export async function f\(/g) ?? []).length, 1);
  assert.match(out, /export async function save\(\)/);
  assert.match(out, /export async function remove\(\)/);
  assert.doesNotMatch(out, /function drop\(|function T\(|function I\(/);
  assert.match(out, /export default async function \(\) \{ throw new Error\('the default export is a server action/);
});

test('verify fix C3 C4 X3 V3: main.mts counts, stories in build/ or public/ folders are seen, the page is found without DESIGN.md', () => {
  const d = project({ design: DESIGN('### Step card\nSteps.\n`@src/components/build/step-card.tsx`\n'), files: {
    '.storybook/main.mts': 'export default {};\n',
    'src/components/build/step-card.stories.tsx': story('Step card'),
    'storybook-static/x.stories.tsx': story('Ignored'),
  } });
  const s = stories({ dir: d });
  assert.equal(s.present, true);
  assert.deepEqual(s.missing, []);
  assert.deepEqual(s.unknown, []);
  fs.rmSync(path.join(d, 'DESIGN.md'));
  const n = stories({ dir: d });
  assert.equal(n.present, true);
  assert.equal(n.designMd, false);
  assert.match(cli('stories', '--dir', d).stdout, /component page: present\nno DESIGN\.md/);
});

// ---------- loose ends: scenarios covered at the script level (component-page verify)
test('quality-gates: Registered without a component page - the entry makes it registered, and stories says there is no page to write to', () => {
  const d = changeProject();
  assert.equal(stories({ dir: d }).present, false, 'no .storybook: the skill writes no story');
  fs.appendFileSync(path.join(d, 'DESIGN.md'), '\n### Chip\nA small label.\n`@src/components/ui/chip.tsx`\n');
  const r = registered({ dir: d, change: 'add-chip', files: ['src/components/ui/chip.tsx'] });
  assert.deepEqual(r.components.map(c => [c.name, c.state, c.entry]), [['Chip', 'registered', 'Chip']]);
});

test('quality-gates: Registered component changed - a changed registered component names its entry, so verify can read it next to the diff', () => {
  const d = changeProject();
  fs.writeFileSync(path.join(d, 'src/components/ui/button.tsx'), "export function Button({ variant, size }: { variant: string; size?: 'sm' | 'md' }) { return null; }\n");
  const [b] = registered({ dir: d, change: 'add-chip', files: ['src/components/ui/button.tsx'] }).components;
  assert.deepEqual([b.name, b.state, b.entry], ['Button', 'registered', 'Buttons']);
});

test('skill-routing: Confirmed component built - once the build adds the entry, the register answer is no longer pending', () => {
  const d = changeProject('- Segmented control `@src/components/ui/segmented-control.tsx`: register');
  assert.equal(registered({ dir: d, change: 'add-chip', files: [] }).pending.length, 1);
  fs.appendFileSync(path.join(d, 'DESIGN.md'), '\n### Segmented control\nPick one of a few.\n`@src/components/ui/segmented-control.tsx`\n');
  const r = registered({ dir: d, change: 'add-chip', files: ['src/components/ui/segmented-control.tsx'] });
  assert.deepEqual(r.pending, []);
  assert.equal(r.components[0].state, 'registered');
});

// ---------- compacted DESIGN.md (impeccable-design-md D1, D2)

const MAP = `---
name: Test
---

# Design System: Test

<!-- impeccable:design-map -->
Components (3): Buttons, Chip, Tabs
Full: .impeccable/design-full.md (read a section when you need its detail)
`;
const FULL = DESIGN([
  '### Buttons\nCompact and confident. `@src/components/ui/button.tsx`\n',
  '### Chip\nA small tag. `@src/components/ui/chip.tsx`\n',
  '### Tabs\nSwitch views. `@src/components/ui/tabs.tsx`\n',
].join('\n'), '- **Pickers** (`tone-picker.tsx`, `canvas/color-grid.tsx`): different jobs.');
const compacted = (extra = {}) => project({ design: MAP, files: {
  '.impeccable/design-full.md': FULL,
  'src/components/ui/button.tsx': 'export function Button() { return null; }\n',
  'src/components/ui/chip.tsx': 'export function Chip() { return null; }\n',
  ...extra,
} });

test('design-system: Compacted DESIGN.md read - status and check read the entries from .impeccable/design-full.md', () => {
  const d = compacted();
  const s = status({ dir: d });
  assert.equal(s.entries, 3);
  assert.equal(s.usable, true);
  assert.equal(s.compacted, true);
  const c = check({ dir: d, run: () => ({ stdout: '{}' }) });
  assert.deepEqual(c.entries.map(e => e.heading), ['Buttons', 'Chip', 'Tabs']);
  assert.equal(c.source, '.impeccable/design-full.md');
  // references resolve from the project folder, not from .impeccable/
  assert.deepEqual(c.stale.map(s => s.ref), ['src/components/ui/tabs.tsx']);
});

test('quality-gates: Compacted DESIGN.md - the design check and the CLI name the full file', () => {
  const r = cli('check', '--dir', compacted());
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /compacted: full text in \.impeccable\/design-full\.md/);
  assert.match(r.stdout, /3 component entries/);
  const st = cli('status', '--dir', compacted());
  assert.match(st.stdout, /DESIGN\.md: 3 component entries/);
  assert.match(st.stdout, /usable for reuse first: yes/);
});

test('design-system: Compacted DESIGN.md read - kept apart, stories and registered use the full text', () => {
  const d = compacted({
    'src/components/plans/tone-picker.tsx': TONE, 'src/components/canvas/color-grid.tsx': GRID,
    'src/components/ui/button.stories.tsx': "import { designSection } from '../../../.storybook/design-md';\nexport default { parameters: { docs: { description: { component: designSection('Buttons') } } } };\n",
  });
  assert.deepEqual(shortlist({ dir: d }).groups.filter(g => g.signal === 'shared props'), []);
  const s = stories({ dir: d });
  assert.deepEqual(s.missing, ['Chip', 'Tabs']);
  assert.deepEqual(s.unknown, []);
  const r = registered({ dir: d, files: ['src/components/ui/chip.tsx'] });
  assert.equal(r.components[0].state, 'registered');
});

test('design-system: Map without its full text - DESIGN.md is read and the missing file is named', () => {
  const d = project({ design: MAP });
  const c = check({ dir: d, run: () => ({ stdout: '{}' }) });
  assert.equal(c.exists, true);
  assert.equal(c.compacted, false);
  assert.equal(c.missingFull, '.impeccable/design-full.md');
  const r = cli('status', '--dir', d);
  assert.match(r.stdout, /\.impeccable\/design-full\.md is missing/);
});

test('design-system: designSource reads DESIGN.md when it is not a map', () => {
  const d = project({ design: DESIGN('### A\nx `@a.tsx`\n') });
  const s = designSource(d);
  assert.equal(s.file, 'DESIGN.md');
  assert.equal(s.compacted, false);
  assert.equal(s.missingFull, null);
});

// ---------- page files from kit 2.6.0 (impeccable-design-md, verify C1)

const OLD_PAGE = path.resolve('tests/fixtures/storybook-2.6.0');
const withOldPage = (edit = {}) => {
  const d = project({ design: MD });
  for (const f of ['design-md.ts', 'design-md-section.ts', 'raw.d.ts']) w(d, `.storybook/${f}`, edit[f] ?? fs.readFileSync(path.join(OLD_PAGE, f), 'utf8'));
  return d;
};

test('design-system: Compacted DESIGN.md on the page - a 2.6.0 page gets the new helpers, and its unedited raw.d.ts goes', () => {
  const d = withOldPage();
  const r = pageFiles({ dir: d, font: 'General Sans' });
  assert.deepEqual(r.updated.sort(), ['.storybook/design-md-section.ts', '.storybook/design-md.ts']);
  assert.deepEqual(r.removed, ['.storybook/raw.d.ts']);
  assert.deepEqual(r.edited, []);
  const helper = fs.readFileSync(path.join(d, '.storybook/design-md.ts'), 'utf8');
  assert.match(helper, /\.impeccable\/design-full\.md/);
  assert.doesNotMatch(helper, /raw\.d\.ts|from '\.\.\/DESIGN\.md\?raw'/, 'no ?raw declaration needed, so no clash with Vite\'s types');
  assert.equal(fs.existsSync(path.join(d, '.storybook/raw.d.ts')), false);
  assert.ok(r.written.includes('.storybook/font-check.stories.tsx'));
});

test('design-system: a 2.6.0 helper edited by hand is never overwritten, and is named so the skill can ask', () => {
  const d = withOldPage({ 'design-md.ts': '// mine\n', 'raw.d.ts': '// my types\n' });
  const r = pageFiles({ dir: d, font: 'General Sans' });
  assert.deepEqual(r.updated, ['.storybook/design-md-section.ts']);
  assert.deepEqual(r.edited, ['.storybook/design-md.ts']);
  assert.deepEqual(r.removed, []);
  assert.equal(fs.readFileSync(path.join(d, '.storybook/design-md.ts'), 'utf8'), '// mine\n');
  assert.equal(fs.readFileSync(path.join(d, '.storybook/raw.d.ts'), 'utf8'), '// my types\n');
});

test('design-system: page-files on a current page changes nothing', () => {
  const d = project({ design: MD });
  pageFiles({ dir: d, font: 'General Sans' });
  const again = pageFiles({ dir: d, font: 'General Sans' });
  assert.deepEqual([again.written, again.updated, again.removed, again.edited], [[], [], [], []]);
  assert.equal(PAGE_FILES.includes('raw.d.ts'), false);
});

test('design-system: page-files CLI names the updated, removed and edited helpers', () => {
  const d = withOldPage({ 'design-md-section.ts': '// mine\n' });
  const r = cli('page-files', '--dir', d, '--font', 'General Sans');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /updated \(the kit's 2\.6\.0 file\): \.storybook\/design-md\.ts/);
  assert.match(r.stdout, /removed \(the kit's 2\.6\.0 file, no longer needed\): \.storybook\/raw\.d\.ts/);
  assert.match(r.stdout, /edited, can't read a compacted DESIGN\.md: \.storybook\/design-md-section\.ts/);
});

// ---------- shortlist-and-storybook-pin: the tested Storybook version

import { storybookInstall } from '../../plugins/kit/scripts/design-system.mjs';
const REG = v => ({ tools: [{ name: 'storybook', ...(v ? { reviewed_version: v } : {}) }] });

test('design-system: Tested Storybook version installed - the command names the reviewed version and npm by default', () => {
  const d = tmpDir('sb-install');
  const r = storybookInstall({ dir: d, registry: REG('11.0.7') });
  assert.equal(r.command, 'npm create storybook@11.0.7 -- --yes --type nextjs --features docs test a11y ai --package-manager npm --no-dev');
  assert.equal(r.tested, true);
});

test('design-system: storybook-install takes the package manager from the lockfile', () => {
  for (const [lock, pm] of [['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lock', 'bun'], ['bun.lockb', 'bun'], ['package-lock.json', 'npm']]) {
    const d = tmpDir('sb-install-' + pm);
    w(d, lock, '');
    assert.match(storybookInstall({ dir: d, registry: REG('11.0.7') }).command, new RegExp(`--package-manager ${pm} `), lock);
  }
});

test('design-system: No tested version on record - latest, marked untested', () => {
  const r = storybookInstall({ dir: tmpDir('sb-install-none'), registry: REG(null) });
  assert.match(r.command, /^npm create storybook@latest -- /);
  assert.equal(r.tested, false);
});

test('design-system: storybook-install CLI prints the command, and a note when untested', () => {
  const d = tmpDir('sb-install-cli');
  const r = cli('storybook-install', '--dir', d);
  assert.equal(r.status, 0, r.stderr);
  const v = JSON.parse(fs.readFileSync(new URL('../../plugins/kit/data/toolkit.json', import.meta.url))).tools.find(t => t.name === 'storybook').reviewed_version;
  assert.match(r.stdout, new RegExp(`npm create storybook@${v.replace(/\./g, '\\.')} -- `));
  assert.doesNotMatch(r.stdout, /hasn't tested/);
});

test('design-system: Popup props alone - leaving them out does not make a popup look smaller and link on two generic props', () => {
  const a = 'export function Picker({ open, onOpenChange, side, value, label }: { open: boolean; onOpenChange: () => void; side: string; value: string; label: string }) { return null; }\n';
  const b = 'export function Field({ value, label, x, y, z }: { value: string; label: string; x: number; y: number; z: number }) { return null; }\n';
  const d = project({ files: { 'src/components/a/picker.tsx': a, 'src/components/b/field.tsx': b } });
  assert.deepEqual(shortlist({ dir: d }).groups, []);
});

test('design-system: storybook-install reads packageManager, then a lockfile up to the git root (workspaces)', () => {
  const d = tmpDir('sb-install-pkgmgr');
  w(d, 'package.json', JSON.stringify({ packageManager: 'yarn@4.5.0' }));
  assert.match(storybookInstall({ dir: d, registry: REG('11.0.7') }).command, /--package-manager yarn /);
  const root = tmpDir('sb-install-ws');
  fs.mkdirSync(path.join(root, '.git'));
  w(root, 'pnpm-lock.yaml', '');
  w(root, 'apps/web/package.json', '{}');
  assert.match(storybookInstall({ dir: path.join(root, 'apps/web'), registry: REG('11.0.7') }).command, /--package-manager pnpm /);
});
