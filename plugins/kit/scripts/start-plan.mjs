// /kit:start planner (design D4, D5, D14; spec: project-starter). Computes every file and tool action
// for a project WITHOUT writing anything. Zero dependencies.
// Usage: node start-plan.mjs --dir <project> [--type <t>] [--opt-in a,b] [--json] [--registry <file.json>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { laneMap, routingBlock, BLOCK_START, BLOCK_END } from './lanes.mjs';
import { loadRegistry, defaultDeps, installFor, nothingToInstall } from './setup.mjs';
import { DEFAULT_DIR, SUBDIRS, stampKnowledgeDir } from './knowledge.mjs';
import { WEB_APP_CONFIG } from './project.mjs';
import { localDate } from './local-date.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACTIVE = ['adopted', 'trial'];
export const GI_START = /^# kit:start.*$/m;
export const GI_END = /^# kit:end.*$/m;

const read = p => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
const norm = s => (s == null ? s : s.replace(/\r\n/g, '\n'));
export const kitVersion = () => JSON.parse(fs.readFileSync(path.join(KIT, '.claude-plugin', 'plugin.json'), 'utf8')).version;
const template = name => fs.readFileSync(path.join(KIT, 'templates', name), 'utf8').replace(/\r\n/g, '\n');
const fill = (t, vars) => t.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));

// ---------- managed blocks (D5) ----------

/** Replace or append a marker-delimited block. start/end: string (literal line) or RegExp (line match). */
export function managedBlock(text, start, end, block) {
  const find = (m, from = 0) => {
    if (typeof m === 'string') { const i = text.indexOf(m, from); return i < 0 ? null : { i, len: m.length }; }
    const re = new RegExp(m.source, m.flags.includes('g') ? m.flags : m.flags + 'g');
    re.lastIndex = from;
    const r = re.exec(text);
    return r ? { i: r.index, len: r[0].length } : null;
  };
  const s = find(start), e = s ? find(end, s.i + s.len) : find(end);
  if (!s && !e) {
    const sep = text.length === 0 ? '' : text.endsWith('\n\n') ? '' : text.endsWith('\n') ? '\n' : '\n\n';
    return { action: 'append', result: text + sep + block + '\n' };
  }
  if (!s || !e) return { action: 'conflict', reason: `damaged kit block: ${s ? 'end' : 'start'} marker missing` };
  const current = text.slice(s.i, e.i + e.len);
  if (current === block) return { action: 'same', result: text };
  return { action: 'replace', result: text.slice(0, s.i) + block + text.slice(e.i + e.len) };
}

// ---------- small line diff (LCS) ----------

export function lineDiff(a, b) {
  const x = norm(a ?? '').split('\n'), y = norm(b ?? '').split('\n');
  if (x.length * y.length > 400000) return `--- current (${x.length} lines)\n+++ proposed (${y.length} lines)\n(too large to diff)`;
  const L = Array.from({ length: x.length + 1 }, () => new Uint32Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) { out.push('  ' + x[i]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push('- ' + x[i++]);
    else out.push('+ ' + y[j++]);
  }
  while (i < x.length) out.push('- ' + x[i++]);
  while (j < y.length) out.push('+ ' + y[j++]);
  // keep changed lines with 2 lines of context
  const keep = new Set();
  out.forEach((l, k) => { if (!l.startsWith('  ')) for (let d = -2; d <= 2; d++) keep.add(k + d); });
  const lines = [];
  let last = -2;
  out.forEach((l, k) => { if (keep.has(k)) { if (k > last + 1 && lines.length) lines.push('  ...'); lines.push(l); last = k; } });
  return lines.join('\n');
}

// ---------- tool selection by tier (spec: "Tools are applied by tier") ----------

export function projectTypes(registry) {
  return [...new Set((registry.tools ?? []).map(t => t.tier).filter(t => t?.startsWith('project-type:')).map(t => t.slice(13)))].sort();
}

export function selectTools(registry, { type = null, optIn = [] } = {}) {
  const chosen = [], offered = [];
  for (const t of registry.tools ?? []) {
    if (t.scope !== 'project' || !ACTIVE.includes(t.status)) continue;
    if (t.tier === 'global') chosen.push({ entry: t, why: 'global tier: every kit project' });
    else if (t.tier === 'project') {
      offered.push(t.name);
      if (optIn.includes(t.name)) chosen.push({ entry: t, why: 'project tier: you opted in' });
    } else if (type && t.tier === `project-type:${type}`) chosen.push({ entry: t, why: `project type ${type}` });
  }
  return { chosen, offered };
}

// ---------- tool versions (tool-version-sync; spec: project-starter "Re-sync brings tools to the tested version") ----------

/** The first x.y.z (or x.y) in a string, e.g. "skill-v4.6.0" -> "4.6.0"; null when there is none. */
export const versionOf = s => /\d+\.\d+(?:\.\d+)*/.exec(String(s ?? ''))?.[0] ?? null;

export function compareVersions(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0) ? 1 : -1;
  return 0;
}

/** The version a project tool recorded in the project (registry `project_version: { file, pattern }`), or null. */
export function projectVersion(entry, dir) {
  const pv = entry.project_version;
  if (!pv?.file || !pv?.pattern) return null;
  return versionOf(new RegExp(pv.pattern, 'm').exec(read(path.join(dir, pv.file)) ?? '')?.[1]);
}

/** The file holds no version the pattern can read (e.g. a changed format): said in the plan, not hidden. */
const versionUnreadable = (entry, dir) => !!entry.project_version?.file && fs.existsSync(path.join(dir, entry.project_version.file)) && !projectVersion(entry, dir);

// OpenSpec writes its project skills for the CLI on this machine. 2.x no longer stamps a version in them, so
// OpenSpec's own dry run says whether they would change (openspec-2-migration D3, D9).
export const OPENSPEC_SKILLS = 'openspec-skills';
export const OPENSPEC_UPDATE_NOTE = 'also removes skills outside your OpenSpec profile (openspec config profile) and the old /opsx: command files';
export const OPENSPEC_DRY_RUN = 'openspec update --dry-run --json';
const DRY_RUN_SINCE = '2.0.0'; // the JSON shape is known from 2.x (trial 2026-11-27); 1.14 has no --dry-run
export const OPENSPEC_NEEDS = '2.1.0'; // kit 2: the 2.x skill names, and `init --scope` (D10)
const DRY_RUN_TIMEOUT = 30000; // spawnSync gives it no stdin, so a prompt reads EOF; the limit covers a hang

const firstLine = s => String(s ?? '').split(/\r?\n/).map(l => l.trim()).find(Boolean) ?? '';

/** Would `openspec update` change this project's skills? { stale, files } or { error }. Writes nothing. */
export function openspecSkillsCheck(dir, deps) {
  const r = deps.run(OPENSPEC_DRY_RUN, { cwd: dir, timeout: DRY_RUN_TIMEOUT });
  if (r.status !== 0) return { error: firstLine(r.stderr) || firstLine(r.stdout) || `exit ${r.status}` };
  let j;
  // The JSON starts on its own line; a banner line before it may contain `{` too (probe X5).
  try { const out = String(r.stdout ?? ''); const at = out.search(/^\{/m); j = at < 0 ? null : JSON.parse(out.slice(at)); } catch { j = null; }
  if (!j || !Array.isArray(j.changes)) return { error: 'its output could not be read' };
  if (Array.isArray(j.failures) && j.failures.length) return { error: firstLine(j.failures[0]?.message ?? j.failures[0]?.error ?? JSON.stringify(j.failures[0])) };
  return { stale: j.changes.length > 0, files: j.changes.length };
}

export const skillsCheckWarning = error => `Couldn't check OpenSpec skills: ${error}; run \`openspec update --dry-run\` yourself`;

function openspecVersions(registry, dir, deps) {
  const entry = (registry.tools ?? []).find(t => t.name === 'openspec');
  const r = deps.run(entry?.check ?? 'openspec --version', { cwd: dir, timeout: 60000 });
  const cli = r.status === 0 ? versionOf(r.stdout) : null;
  const tested = versionOf(entry?.reviewed_version);
  const warnings = [], tools = [];
  const install = installFor(entry, deps.platform) ?? 'see /kit:setup';
  // Not on the machine (non-zero exit): the prerequisites check reports it, as before. A version it prints but
  // can't be read could be 1.x, which rejects `init --scope`: no init, and say so (verify, code review).
  if (!cli && r.status === 0) {
    warnings.push(`Couldn't read the OpenSpec version (\`openspec --version\` printed "${firstLine(r.stdout)}"); this kit version needs OpenSpec ${OPENSPEC_NEEDS} or newer: ${install}`);
    return { warnings, tools, tooOld: true };
  }
  if (!cli) return { warnings, tools, cli };
  const older = tested && compareVersions(cli, tested) < 0;
  const tooOld = compareVersions(cli, OPENSPEC_NEEDS) < 0;
  if (tooOld) warnings.push(`This kit version needs OpenSpec ${OPENSPEC_NEEDS} or newer (tested ${tested ?? OPENSPEC_NEEDS}); this machine has ${cli}. Finish any open OpenSpec changes first, then update: ${install}`);
  else if (older) warnings.push(`OpenSpec ${cli} is older than the kit tested (${tested}); update it: ${install}`);
  if (tooOld) return { warnings, tools, tooOld };
  // D9: below the tested CLI (or before 2.x) the dry run isn't run; the warning above already says what to do.
  if (!fs.existsSync(path.join(dir, 'openspec')) || older || compareVersions(cli, DRY_RUN_SINCE) < 0) return { warnings, tools, cli };
  // A config set to another scope is a conflict (configAction): no update that could write skills outside the project.
  const cf = configFile(dir);
  const scope = cf ? configScope(read(path.join(dir, cf))) : null;
  if (scope && scope !== 'project') return { warnings, tools, cli };
  const c = openspecSkillsCheck(dir, deps);
  if (c.error) warnings.push(skillsCheckWarning(c.error));
  else if (c.stale) tools.push({ name: OPENSPEC_SKILLS, tier: 'global', status: entry?.status ?? 'adopted', action: 'update', from: `${c.files} file(s) out of date`, tested: cli, to: cli, command: 'openspec update', note: OPENSPEC_UPDATE_NOTE, why: "this project's OpenSpec skills" });
  return { warnings, tools, cli };
}

function toolAction(entry, dir, deps) {
  const base = { name: entry.name, tier: entry.tier, status: entry.status };
  if (nothingToInstall(entry)) return { ...base, action: 'present' };
  const check = deps.run(entry.check, { cwd: dir, timeout: 60000 });
  const present = check.status === 0 && (!entry.check_match || new RegExp(entry.check_match, 'm').test(check.stdout));
  if (present) {
    const from = projectVersion(entry, dir), tested = versionOf(entry.reviewed_version);
    if (from && tested && compareVersions(from, tested) < 0 && entry.update) return { ...base, action: 'update', from, tested, command: entry.update };
    if (from && tested && compareVersions(from, tested) > 0) return { ...base, action: 'present', newer: from, tested };
    if (versionUnreadable(entry, dir)) return { ...base, action: 'present', unreadable: entry.project_version.file };
    return { ...base, action: 'present' };
  }
  // Installed but waiting on the user (e.g. OAuth not done): the check runs, its match fails. Don't reinstall.
  if (check.status === 0 && entry.check_match && entry.install_note) return { ...base, action: 'pending', command: null, note: entry.install_note };
  const command = entry.plugin ? `claude plugin install ${entry.plugin} --scope project --json` : installFor(entry, deps.platform);
  if (entry.interactive) return { ...base, action: 'pending', command, note: entry.install_note ?? 'needs you to complete it' };
  if (!command) return { ...base, action: 'pending', command: null, note: `no install command for ${deps.platform}` };
  return { ...base, action: 'install', kind: entry.plugin ? 'plugin' : 'command', plugin: entry.plugin ?? null, command, note: entry.install_note ?? null };
}

// ---------- question context (followups D5; spec: project-starter "Starter questions carry context") ----------

export const DEFAULT_RECOMMEND = { recommend: 'no', why: 'optional; add it later when a change needs it' };

// Config files that make a project type likely. Only types the registry defines are recommended.
export const TYPE_HINTS = {
  'web-ui': { pattern: WEB_APP_CONFIG, why: f => `found ${f}: this is a web app` },
};

const ACTION_ABOUT = {
  '.gitignore': ["Adds the kit's block: keeps personal Claude Code settings out of git", 'yes', 'your settings.local.json stays private; only the kit block changes'],
  'CLAUDE.md': ["Adds or updates the kit's routing section: which skill to use per phase, plus the knowledge and PRD rules", 'yes', "the agent follows the kit's workflow; your own text in the file is kept"],
  'openspec/config.yaml': ["Points OpenSpec's context at docs/project-context.md", 'yes', 'every proposal then reads your project context'],
  '.claude/kit.json': ['The kit stamp: kit version, project type, tools and knowledge folder', 'yes', 'the kit reads it to re-sync this project later'],
  'docs/project-context.md': ['Your project context doc (problem, users, what it does, rules for the agent, decisions); yours once created', 'yes', 'OpenSpec reads it before every proposal'],
  knowledge: ['A folder of the knowledge tree (notes, PRDs, assets, archive)', 'yes', '/kit:capture and /kit:prd keep notes and PRDs there'],
};

export function aboutAction(id, knowledgeDir = DEFAULT_DIR) {
  const key = id.startsWith(`${knowledgeDir}/`) ? 'knowledge' : id;
  const a = ACTION_ABOUT[key];
  return a ? { about: a[0], recommend: a[1], why: a[2] } : {};
}

/** The type a previous setup saved in .claude/kit.json ('none' when it chose none); undefined on a first setup (rc-fixes). */
export function savedType(stamp) {
  if (!stamp || !Object.hasOwn(stamp, 'project_type')) return undefined;
  return stamp.project_type ?? 'none';
}

/** Project types with the tools each adds, and a recommendation from the project's config files. */
export function typeOptions(registry, dir) {
  let files = [];
  try { files = fs.readdirSync(dir); } catch { /* new folder */ }
  return projectTypes(registry).map(name => {
    const tools = (registry.tools ?? []).filter(t => t.tier === `project-type:${name}` && ACTIVE.includes(t.status)).map(t => t.name);
    const hint = TYPE_HINTS[name];
    const hit = hint && files.find(f => hint.pattern.test(f));
    return { name, tools, about: tools.length ? `adds ${tools.join(', ')}` : 'adds no tools yet', recommended: !!hit, why: hit ? hint.why(hit) : null };
  });
}

/** Opt-in (project-tier) tools with their registry reason and recommendation. */
export function offeredTools(registry, names) {
  return names.map(n => {
    const t = (registry.tools ?? []).find(x => x.name === n) ?? {};
    const r = t.recommend ? { recommend: t.recommend, why: t.recommend_why } : DEFAULT_RECOMMEND;
    return { name: n, about: t.reason ?? '', ...r };
  });
}

// ---------- the plan ----------

/**
 * plan = { project, dir, type, kitVersion, actions: [...], tools: [...], offered: [...], stamp, changes, conflicts }
 * action  (files/commands): create | same | differs | conflict | keep | run | after-init
 * tool    (per project):    present | install | pending
 */
export function planProject({ dir, type = null, optIn = [], registry = loadRegistry(), version = kitVersion(), today = localDate(), deps = defaultDeps() }) {
  const abs = path.resolve(dir);
  const project = path.basename(abs);
  const actions = [];
  // A stamp that exists but doesn't parse is never treated as missing: overwriting it would lose every saved setting.
  const stampRaw = read(path.join(abs, '.claude', 'kit.json'));
  const stampCur = (() => { try { return stampRaw == null ? null : JSON.parse(stampRaw.replace(/^\uFEFF/, '')); } catch { return null; } })();
  const stampBroken = stampRaw != null && stampCur == null;
  const knowledgeDir = stampKnowledgeDir(stampCur);
  const file = (rel, proposed, { owned = true } = {}) => {
    const cur = norm(read(path.join(abs, rel)));
    if (cur == null) return actions.push({ id: rel, kind: 'file', action: 'create', content: proposed });
    if (!owned) return actions.push({ id: rel, kind: 'file', action: 'keep', reason: 'exists; yours, never edited by the kit' });
    return null; // caller handles managed files
  };

  // git
  actions.push(fs.existsSync(path.join(abs, '.git')) ? { id: 'git', kind: 'run', action: 'same' } : { id: 'git', kind: 'run', action: 'run', command: 'git init' });

  // .gitignore (managed block)
  const gi = template('gitignore-block.txt').trimEnd();
  const giCur = norm(read(path.join(abs, '.gitignore')));
  if (giCur == null) actions.push({ id: '.gitignore', kind: 'file', action: 'create', content: gi + '\n' });
  else {
    const m = managedBlock(giCur, GI_START, GI_END, gi);
    actions.push(m.action === 'same' ? { id: '.gitignore', kind: 'file', action: 'same' }
      : m.action === 'conflict' ? { id: '.gitignore', kind: 'file', action: 'conflict', reason: m.reason }
      : { id: '.gitignore', kind: 'file', action: 'differs', content: m.result, diff: lineDiff(giCur, m.result) });
  }

  // CLAUDE.md (managed routing block)
  const block = routingBlock(laneMap(registry), { kitVersion: version, knowledgeDir, libraryDocs: true, qualityGates: true });
  const cmCur = norm(read(path.join(abs, 'CLAUDE.md')));
  if (cmCur == null) actions.push({ id: 'CLAUDE.md', kind: 'file', action: 'create', content: fill(template('CLAUDE.md'), { project, routing: block }) });
  else {
    const m = managedBlock(cmCur, BLOCK_START, BLOCK_END, block);
    actions.push(m.action === 'same' ? { id: 'CLAUDE.md', kind: 'file', action: 'same' }
      : m.action === 'conflict' ? { id: 'CLAUDE.md', kind: 'file', action: 'conflict', reason: m.reason }
      : { id: 'CLAUDE.md', kind: 'file', action: 'differs', content: m.result, diff: lineDiff(cmCur, m.result) });
  }

  // project context doc: created once, then the user's
  file('docs/project-context.md', fill(template('project-context.md'), { project, date: today }), { owned: false });

  // knowledge folder: create only missing subfolders (a .gitkeep keeps them in git); never touch what's there
  for (const sub of SUBDIRS) {
    const rel = `${knowledgeDir}/${sub}`;
    actions.push(fs.existsSync(path.join(abs, rel)) ? { id: `${rel}/`, kind: 'file', action: 'same' } : { id: `${rel}/.gitkeep`, kind: 'file', action: 'create', content: '' });
  }

  // OpenSpec + config pointing to the context doc; kit 2 doesn't init with a 1.x CLI (openspec-2-migration D10)
  const os_ = openspecVersions(registry, abs, deps);
  const hasOpenspec = fs.existsSync(path.join(abs, 'openspec'));
  actions.push(hasOpenspec ? { id: 'openspec', kind: 'run', action: 'same' }
    : os_.tooOld ? { id: 'openspec', kind: 'run', action: 'skip', reason: `needs OpenSpec ${OPENSPEC_NEEDS} or newer; see the warning` }
    : { id: 'openspec', kind: 'run', action: 'run', command: OPENSPEC_INIT });
  const cfgId = configFile(abs);
  const cfg = cfgId ? norm(read(path.join(abs, cfgId))) : null;
  // kit-close D2: the after-archive close action needs OpenSpec 2.3 or newer.
  const lifecycle = !!os_.cli && compareVersions(os_.cli, LIFECYCLE_SINCE) >= 0;
  if (!hasOpenspec && os_.tooOld) { /* no init, so no config to point yet */ }
  else if (!hasOpenspec) actions.push({ id: 'openspec/config.yaml', kind: 'file', action: 'after-init', lifecycle, reason: `point context at docs/project-context.md${lifecycle ? ' and add the kit\'s after-archive close action' : ''} after openspec init` });
  // openspec-2-migration D12: openspec/ without a config gets one now (an AFTER step would find no file to edit).
  else if (cfg == null) actions.push({ id: 'openspec/config.yaml', kind: 'file', action: 'create', content: configAction('schema: spec-driven\n', { scope: !os_.tooOld, lifecycle }).content });
  // OpenSpec reads config.yml when there's no config.yaml: that file is the one to change (verify, code review).
  else actions.push(configAction(cfg, { scope: !os_.tooOld, lifecycle, id: cfgId }));

  // tools by tier
  const { chosen, offered } = selectTools(registry, { type, optIn });
  const tools = chosen.map(({ entry, why }) => ({ ...toolAction(entry, abs, deps), why, ...(entry.first_use ? { firstUse: entry.first_use } : {}), ...(entry.install_why ? { installWhy: entry.install_why } : {}) }));
  tools.push(...os_.tools);
  const warnings = os_.warnings;

  // stamp
  const KNOWN = ['kit_version', 'setup_date', 'knowledge_dir', 'project_type', 'opted_in', 'tools'];
  const stamp = {
    kit_version: version,
    setup_date: stampCur?.setup_date ?? today,
    knowledge_dir: knowledgeDir,
    project_type: type,
    opted_in: [...optIn].sort(),
    tools: tools.filter(t => t.name !== OPENSPEC_SKILLS).map(t => t.name).sort(),
    // Settings other skills saved here (reports, close, health...) are kept as they are.
    ...Object.fromEntries(Object.entries(stampCur ?? {}).filter(([k]) => !KNOWN.includes(k))),
  };
  const stampJson = JSON.stringify(stamp, null, 2) + '\n';
  const sameStamp = (a, b) => JSON.stringify(Object.keys(a).sort().map(k => [k, a[k]])) === JSON.stringify(Object.keys(b).sort().map(k => [k, b[k]]));
  const stampAction = stampBroken ? 'differs' : !stampCur ? 'create' : sameStamp(stampCur, stamp) ? 'same' : 'differs';
  actions.push({ id: '.claude/kit.json', kind: 'file', action: stampAction, content: stampJson, ...(stampAction === 'differs' ? { diff: lineDiff(stampBroken ? stampRaw.trimEnd() : JSON.stringify(stampCur, null, 2), stampJson.trimEnd()) } : {}), ...(stampBroken ? { reason: "the file isn't valid JSON, so its saved settings can't be kept: fix it by hand, or say yes to replace it" } : {}) });

  for (const a of actions) if (a.kind === 'file') Object.assign(a, aboutAction(a.id, knowledgeDir));
  const changes = actions.filter(a => !['same', 'keep', 'skip'].includes(a.action)).length + tools.filter(t => ['install', 'update'].includes(t.action)).length;
  const conflicts = actions.filter(a => a.action === 'conflict').length;
  return { project, dir: abs, knowledgeDir, type, optIn: [...optIn].sort(), kitVersion: version, actions, tools, offered, offeredTools: offeredTools(registry, offered), types: projectTypes(registry), typeOptions: typeOptions(registry, abs), savedType: savedType(stampCur), warnings, docsLater: !fs.existsSync(path.join(abs, knowledgeDir, 'docs')), roadmapLater: !fs.existsSync(path.join(abs, knowledgeDir, 'roadmaps', 'roadmap.md')), changes, conflicts };
}

export const CONTEXT_LINE = 'Project context, decisions and open ideas: docs/project-context.md. Read it before any proposal.';

// build-prereqs D3: OpenSpec passes per-artifact rules to the agent writing that artifact.
export const TASKS_RULE = "Don't add tasks that need a running app, a browser or a check by hand; cover behavior with automated tests. /kit:verify offers a browser check on request.";
const TASKS_ITEM = `- "${TASKS_RULE}"`;

/** The context pointer and the tasks rule (build-prereqs D5): any part that can't be placed makes the file a conflict. */
/** The project's OpenSpec config file: openspec/config.yaml, else openspec/config.yml (as OpenSpec reads it), else null. */
export function configFile(dir) {
  for (const f of ['openspec/config.yaml', 'openspec/config.yml']) if (fs.existsSync(path.join(dir, f))) return f;
  return null;
}

export function configAction(cfg, { scope = true, lifecycle = false, id = 'openspec/config.yaml' } = {}) {
  cfg = cfg.replace(/\r\n/g, '\n');
  const missing = [];
  let result = cfg;
  if (!result.includes('docs/project-context.md')) {
    if (!/^context:/m.test(result)) result = configWithContext(result);
    else {
      const r = appendToContextBlock(result);
      if (r == null) missing.push('config has a one-line context: entry; add a line pointing to docs/project-context.md yourself');
      else result = r;
    }
  }
  const t = withTasksRule(result);
  if (t == null) missing.push(`rules: isn't a block; add this under rules.tasks yourself: ${TASKS_ITEM}`);
  else result = t;
  // scope: false with a CLI older than 2.1, which doesn't know the key (verify, code review).
  const sc = scope ? withSkillsScope(result) : result;
  if (sc == null) missing.push(`the config has "skillsScope: ${configScope(result)}"; the kit keeps OpenSpec skills per project: change it to ${SKILLS_SCOPE_LINE} yourself`);
  else result = sc;
  // lifecycle: only with OpenSpec 2.3 or newer, which knows the key (kit-close D2).
  // A lifecycle block the kit can't extend is a note of its own: the other fixes still apply (verify C2).
  let note = null;
  if (lifecycle) {
    const lc = withCloseAction(result);
    if (typeof lc === 'string') result = lc;
    else note = lc.conflict;
  }
  if (missing.length) return { id, kind: 'file', action: 'conflict', reason: missing.join('; ') + (note ? `. ${note}` : '') };
  if (note && result === cfg) return { id, kind: 'file', action: 'conflict', reason: note };
  if (note) return { id, kind: 'file', action: 'differs', content: result, diff: lineDiff(cfg, result), reason: `by hand: ${note}` };
  if (result === cfg) return { id, kind: 'file', action: 'same' };
  return { id, kind: 'file', action: 'differs', content: result, diff: lineDiff(cfg, result) };
}

// openspec-2-migration D2: OpenSpec 2.1+ installs skills globally unless told otherwise.
export const OPENSPEC_INIT = 'openspec init --scope project --tools claude';
export const SKILLS_SCOPE_LINE = 'skillsScope: project';

/** Records that OpenSpec's skills stay in the project (after `schema:`); null when the config sets another scope. */
export function withSkillsScope(cfg) {
  const found = configScope(cfg);
  if (found != null) return found === 'project' ? cfg : null;
  const lines = cfg.split('\n');
  const s = lines.findIndex(l => /^schema:/.test(l));
  if (s < 0) return cfg.replace(/\s*$/, '\n') + `${SKILLS_SCOPE_LINE}\n`; // no schema: line: at the end, below any comments
  lines.splice(s + 1, 0, SKILLS_SCOPE_LINE);
  return lines.join('\n');
}

/** The config's `skillsScope` value (quotes removed), or null when it has none. */
export function configScope(cfg) {
  const m = /^skillsScope:[ \t]*([^\s#]*)/m.exec(String(cfg ?? ''));
  return m ? m[1].replace(/^["']|["']$/g, '') : null;
}

/** Adds the kit's line to rules.tasks (build-prereqs D4); null when `rules:` or `tasks:` isn't a block it can safely add to. */
export function withTasksRule(cfg) {
  if (cfg.includes(TASKS_RULE)) return cfg;
  const lines = cfg.split('\n');
  const r = lines.findIndex(l => /^rules:/.test(l));
  if (r < 0) return cfg.replace(/\s*$/, '\n') + `\nrules:\n  tasks:\n    ${TASKS_ITEM}\n`;
  if (!/^rules:\s*(#.*)?$/.test(lines[r])) return null;
  let indent = null, tasks = -1;
  for (let i = r + 1; i < lines.length; i++) {
    if (!lines[i].trim() || /^\s*#/.test(lines[i])) continue;
    const m = /^(\s+)\S/.exec(lines[i]);
    if (!m) break;
    indent ??= m[1];
    if (m[1] !== indent || !/^\s+tasks:/.test(lines[i])) continue;
    if (!/^\s+tasks:\s*(#.*)?$/.test(lines[i])) return null; // e.g. tasks: []
    tasks = i;
  }
  indent ??= '  ';
  if (tasks < 0) {
    lines.splice(r + 1, 0, `${indent}tasks:`, `${indent}${indent}${TASKS_ITEM}`);
    return lines.join('\n');
  }
  // The new item takes the list's own indent; an empty tasks: gets one level deeper.
  const next = lines.slice(tasks + 1).find(l => l.trim() && !/^\s*#/.test(l));
  const item = next && /^(\s*)- /.exec(next);
  const itemIndent = item && item[1].length >= indent.length ? item[1] : indent + indent;
  lines.splice(tasks + 1, 0, `${itemIndent}${TASKS_ITEM}`);
  return lines.join('\n');
}

// kit-close D2 (spec: project-starter "Close starts after an archive"): OpenSpec 2.3 lifecycle actions. The wording is
// the one checked in kit-close task 1.1; mode suggest is the user's choice (decision D1).
export const LIFECYCLE_SINCE = '2.3.0';
export const CLOSE_ACTION = [
  '    kit-close:',
  '      title: Finish the change with the kit',
  '      instructions: |',
  '        Run /kit:close for the archived change (use the Skill tool with skill kit:close), passing the change name.',
  "        If the kit isn't installed in this project, skip this action.",
];
export const CLOSE_TRIGGER = ['    - on: change.archive.completed', '      action: kit-close', '      mode: suggest'];
const CLOSE_BY_HAND = `add the kit's close action under lifecycle yourself: actions.kit-close (instructions: run /kit:close for the archived change) and a trigger on change.archive.completed, mode suggest`;

/**
 * Adds the kit's `kit-close` action and its trigger to the config's `lifecycle:` block (creating the block when there
 * is none), keeping every other action and trigger. Returns the config, or { conflict } when the block can't be safely
 * extended (flow style, other indents) or already holds a different `kit-close` (spec: "Existing lifecycle actions kept").
 */
export function withCloseAction(cfg) {
  const lines = cfg.split('\n');
  const start = lines.findIndex(l => /^lifecycle:/.test(l));
  if (start < 0) return cfg.replace(/\s*$/, '\n') + ['', 'lifecycle:', '  actions:', ...CLOSE_ACTION, '  triggers:', ...CLOSE_TRIGGER, ''].join('\n');
  if (!/^lifecycle:\s*(#.*)?$/.test(lines[start])) return { conflict: CLOSE_BY_HAND };
  let end = start + 1;
  while (end < lines.length && (!lines[end].trim() || /^\s/.test(lines[end]))) end++;
  while (end > start + 1 && !lines[end - 1].trim()) end--; // trailing blank lines belong after the block
  const body = lines.slice(start + 1, end);
  // Only the layout the kit writes is extended: keys at 2 spaces, action ids at 4, trigger items as "    - " at 4.
  // Anything else (4-space keys, a same-indent triggers list, tabs, other keys) is a conflict, never rewritten
  // (spec: project-starter "Existing lifecycle actions kept"; verify V8, C1).
  let sec = null;
  for (const l of body) {
    if (!l.trim() || /^\s*#/.test(l)) continue;
    if (/\t/.test(l.match(/^\s*/)[0])) return { conflict: CLOSE_BY_HAND };
    const ind = l.match(/^ */)[0].length;
    if (ind === 2) {
      const k = /^  (actions|triggers):\s*(#.*)?$/.exec(l);
      if (!k) return { conflict: CLOSE_BY_HAND };
      sec = k[1];
    } else if (ind < 4 || !sec) return { conflict: CLOSE_BY_HAND };
    else if (ind === 4 && sec === 'actions' && !/^    [A-Za-z0-9_-]+:/.test(l)) return { conflict: CLOSE_BY_HAND };
    else if (ind === 4 && sec === 'triggers' && !/^    - /.test(l)) return { conflict: CLOSE_BY_HAND };
  }
  const keyAt = k => body.findIndex(l => new RegExp(`^  ${k}:`).test(l));
  const section = k => {
    const i = keyAt(k);
    if (i < 0) return null;
    if (!new RegExp(`^  ${k}:\\s*(#.*)?$`).test(body[i])) return { bad: true };
    let j = i + 1;
    while (j < body.length && (!body[j].trim() || /^ {3,}/.test(body[j]))) j++;
    return { i, j };
  };
  const acts = section('actions'), trigs = section('triggers');
  if (acts?.bad || trigs?.bad) return { conflict: CLOSE_BY_HAND };
  // The kit's action already there: the same text is fine, a different one is the user's to sort out.
  const at = acts ? body.slice(acts.i + 1, acts.j).findIndex(l => /^    kit-close:\s*$/.test(l)) : -1;
  let hasAction = false;
  if (at >= 0) {
    const from = acts.i + 1 + at;
    let to = from + 1;
    while (to < acts.j && (!body[to].trim() || /^ {5,}/.test(body[to]))) to++;
    while (to > from + 1 && !body[to - 1].trim()) to--;
    if (body.slice(from, to).join('\n') !== CLOSE_ACTION.join('\n')) return { conflict: `the config already has a different kit-close action. Please ${CLOSE_BY_HAND}` };
    hasAction = true;
  }
  const hasTrigger = trigs ? body.slice(trigs.i + 1, trigs.j).some(l => /^\s+action:\s*kit-close\s*$/.test(l)) : false;
  if (hasAction && hasTrigger) return cfg;
  // Each insert at the end of its section (or of the block), applied from the bottom up so earlier indexes stay right.
  const ops = [];
  if (!hasAction) ops.push(acts ? { at: acts.j, add: CLOSE_ACTION } : { at: 0, add: ['  actions:', ...CLOSE_ACTION] });
  if (!hasTrigger) ops.push(trigs ? { at: trigs.j, add: CLOSE_TRIGGER } : { at: body.length, add: ['  triggers:', ...CLOSE_TRIGGER] });
  const out = [...body];
  for (const op of ops.sort((a, b) => b.at - a.at)) out.splice(op.at, 0, ...op.add);
  return [...lines.slice(0, start + 1), ...out, ...lines.slice(end)].join('\n');
}

/** Appends the pointer as the last line of an existing `context: |` block; null when context isn't a block. */
export function appendToContextBlock(cfg) {
  const lines = cfg.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex(l => /^context:\s*[|>][-+]?\s*$/.test(l));
  if (start < 0) return null;
  let last = start, indent = '  ';
  for (let i = start + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const m = /^(\s+)\S/.exec(lines[i]);
    if (!m) break;
    if (last === start) indent = m[1];
    last = i;
  }
  lines.splice(last + 1, 0, `${indent}${CONTEXT_LINE}`);
  return lines.join('\n');
}

export const configWithContext = cfg => cfg.replace(/\s*$/, '\n') + `\ncontext: |\n  ${CONTEXT_LINE}\n`;

export const ROADMAP_LATER = "optional: when you want the goals in order, what's left and the decisions waiting in one place, run /kit:roadmap, any time";
export const DOCS_LATER = "optional: when you want a browsable page of what's built (worth it beyond a day or two of work), run /kit:docs, any time, also mid-project";

export function formatPlan(p) {
  const lines = [`Project: ${p.project}  (${p.dir})`, `Type: ${p.type ?? '(none)'}   kit ${p.kitVersion}`, ''];
  for (const a of p.actions) {
    const tag = { create: 'CREATE', same: 'same', differs: 'CHANGE', conflict: 'CONFLICT', keep: 'keep', run: 'RUN', 'after-init': 'AFTER', skip: 'SKIP' }[a.action] ?? a.action;
    lines.push(`  ${tag.padEnd(8)} ${a.id}${a.command ? `  -> ${a.command}` : ''}${a.reason ? `  (${a.reason})` : ''}`);
    if (a.diff) lines.push(a.diff.split('\n').map(l => '           ' + l).join('\n'));
  }
  if (p.tools.length) lines.push('', 'Tools for this project:');
  for (const t of p.tools) {
    const tag = { present: 'ok', install: 'INSTALL', pending: 'YOU', update: 'UPDATE' }[t.action];
    const version = t.action === 'update' ? (t.name === OPENSPEC_SKILLS ? `  ${t.from}, for this machine's OpenSpec ${t.to}` : t.to ? `  ${t.from} -> ${t.to} (this machine's OpenSpec)` : `  ${t.from} -> latest (tested ${t.tested})`) : t.newer ? `  ${t.newer}, newer than the kit tested (${t.tested})` : t.unreadable ? `  version not readable from ${t.unreadable}` : '';
    lines.push(`  ${tag.padEnd(8)} ${t.name.padEnd(16)} ${t.why}${version}${t.command && t.action !== 'present' ? `\n           ${t.command}` : ''}${t.note && ['pending', 'update'].includes(t.action) ? `\n           note: ${t.note}` : ''}${t.installWhy && !['present', 'update'].includes(t.action) ? `\n           why: ${t.installWhy}` : ''}`);
  }
  for (const w of p.warnings ?? []) lines.push(`  WARNING  ${w}`);
  const later = p.tools.filter(x => x.firstUse);
  if (later.length || p.docsLater || p.roadmapLater) {
    lines.push('', 'Later (when you first use it):');
    for (const x of later) lines.push(`  ${x.name.padEnd(16)} ${x.firstUse}`);
    // Living docs stay optional (spec: project-starter "Docs page mentioned at setup"); the line lives here, not in the skill.
    if (p.docsLater) lines.push(`  ${'kit:docs'.padEnd(16)} ${DOCS_LATER}`);
    // The roadmap is optional too (spec: project-starter "Roadmap mentioned at setup"): mentioned, never asked or created.
    if (p.roadmapLater) lines.push(`  ${'kit:roadmap'.padEnd(16)} ${ROADMAP_LATER}`);
  }
  const notOpted = p.offered.filter(n => !p.optIn.includes(n));
  if (notOpted.length) {
    // One-question setup (followups D5b): opt-ins are listed, never asked; added on demand when a change needs them.
    lines.push('', 'Available on demand (not installed now; added when a change needs them):');
    for (const o of (p.offeredTools ?? []).filter(x => notOpted.includes(x.name))) lines.push(`  ${o.name.padEnd(16)} ${o.about}`);
  }
  lines.push('', p.conflicts ? `${p.conflicts} conflict(s) need you; they will be skipped.` : p.changes ? `${p.changes} change(s) to apply.` : 'Nothing to change.');
  return lines.join('\n');
}

export function parseArgs(argv) {
  const o = { dir: process.cwd(), type: null, optIn: [], json: false, accept: [] };
  // --home and --registry exist for evals/tests: a sandbox home for projects.json, a fake registry.
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dir') o.dir = argv[++i];
    else if (a === '--type') o.type = argv[++i] === 'none' ? null : argv[i];
    else if (a === '--opt-in') o.optIn = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
    else if (a === '--accept') o.accept = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
    else if (a === '--json') o.json = true;
    else if (a === '--files-only') o.filesOnly = true;
    else if (a === '--home') o.home = argv[++i];
    else if (a === '--registry') o.registry = loadRegistry(argv[++i]);
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const o = parseArgs(process.argv.slice(2));
  const p = planProject(o);
  console.log(o.json ? JSON.stringify(p, null, 2) : formatPlan(p));
}
