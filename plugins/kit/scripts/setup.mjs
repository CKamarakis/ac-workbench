// One-command machine setup from the registry (design D13; spec: tool-setup). Zero dependencies.
//   node setup.mjs plan  [--json]          -> what is present / missing / skipped, plus warnings
//   node setup.mjs apply [--json] [name..] -> install the missing machine tools (all, or only the named ones)
//   --registry <file.json>                  -> use another registry (tests, evals); default: ../data/toolkit.json
// The skill shows the plan and asks for confirmation before calling `apply`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { locate, pathWith, findAll } from './locate.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACTIVE = ['adopted', 'trial'];
/** The kit's own plugin id: per project like every tool, but it runs /kit:start itself (kit-per-project). */
export const KIT_PLUGIN = 'kit@ac-workbench';

/** True for a registry entry with nothing to install (`install: none`); the one place that knows the form (kit-followups D5). */
export const nothingToInstall = entry => entry?.install === 'none';

/** The install command for this platform: its own key, else `all`, else null (kit-cross-platform D1). */
export function installFor(entry, platform) {
  if (nothingToInstall(entry)) return null;
  return entry?.install?.[platform] ?? entry?.install?.all ?? null;
}

const BREW_HINT = 'install Homebrew from https://brew.sh, then re-run /kit:setup';

export function loadRegistry(file = path.join(KIT, 'data', 'toolkit.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

// Default runner: a shell command with a PATH that includes the tools' real folders.
// Windows Git\cmd comes first so `claude plugin install` can clone with submodules (evals/trials/plugin-cli.md).
export function defaultDeps() {
  const tools = ['git', 'node', 'npm', 'claude', 'gh', 'winget', 'brew', 'openspec', 'gitleaks', 'playwright-cli'];
  const located = Object.fromEntries(tools.map(t => [t, locate(t, { preferKnown: t === 'git' })]));
  const env = { ...process.env, PATH: pathWith(located) };
  return {
    platform: process.platform,
    hasBrew: () => Boolean(located.brew),
    userSettings: () => readJson(path.join(os.homedir(), '.claude', 'settings.json')),
    run: (command, { timeout = 300000, cwd } = {}) => {
      const r = spawnSync(command, { shell: true, encoding: 'utf8', env, timeout, cwd });
      return { status: r.status ?? -1, stdout: r.stdout ?? '', stderr: (r.stderr ?? '') + (r.error ? String(r.error) : '') };
    },
    // openspec-2-migration D16: every copy of a tool, in the order they run, with the version each prints.
    // Same PATH as `run` (node found, same order), so each npm .cmd can start and "runs first" is what `run` runs.
    copies: name => findAll(name, { env }).map(p => {
      const r = spawnSync(`"${p}" --version`, { shell: true, encoding: 'utf8', timeout: 30000, env });
      return { path: p, version: r.status === 0 ? (/\d+\.\d+(?:\.\d+)*/.exec(r.stdout ?? '')?.[0] ?? null) : null };
    }),
  };
}

/** Two copies of a CLI that print different versions: one warning naming both (D16), or null. Changes nothing. */
export function copiesWarning(name, copies = []) {
  const known = copies.filter(c => c.version);
  if (new Set(known.map(c => c.version)).size < 2) return null;
  // "runs first" is the first copy found, readable or not (verify, code review).
  const list = copies.map((c, i) => `${c.path} (${c.version ?? 'version not readable'}${i === 0 ? ', runs first' : ''})`).join('; ');
  return `${name} is installed more than once with different versions: ${list}. Update the other copy too, or remove the one you don't use (often one comes from a Node version manager such as fnm, the other from the npm global folder).`;
}

function isPresent(entry, deps) {
  const r = deps.run(entry.check, { timeout: 60000 });
  if (r.status !== 0) return { present: false, detail: firstLine(r.stderr) || `check exited ${r.status}` };
  if (entry.check_match && !new RegExp(entry.check_match, 'm').test(r.stdout)) {
    return { present: false, detail: `check output did not match /${entry.check_match}/` };
  }
  return { present: true, detail: entry.check_match ? `found ${entry.check_match}` : firstLine(r.stdout) };
}

const firstLine = s => String(s).trim().split(/\r?\n/)[0]?.slice(0, 160) ?? '';

/**
 * Plan: classify every registry entry.
 *   present / missing   adopted|trial entries with scope machine
 *   skipped             dropped|later entries, and project-scope entries (enabled per project by the starter)
 *   warnings            project-scope plugins found enabled in the user-level settings (spec: never global)
 */
export function plan(registry, deps = defaultDeps()) {
  const out = { present: [], missing: [], skipped: [], warnings: [] };
  for (const e of registry.tools ?? []) {
    if (!ACTIVE.includes(e.status)) { out.skipped.push({ name: e.name, reason: `status ${e.status}` }); continue; }
    if (e.scope !== 'machine') { out.skipped.push({ name: e.name, reason: 'project scope (enabled per project by /kit:start)' }); continue; }
    if (nothingToInstall(e)) { out.skipped.push({ name: e.name, reason: `nothing to install: ${e.install_note ?? ''}`.trim() }); continue; }
    const p = isPresent(e, deps);
    const item = { name: e.name, detail: p.detail, install: installFor(e, deps.platform) };
    (p.present ? out.present : out.missing).push(item);
  }
  // D16: only for OpenSpec, the npm CLI whose version the kit depends on.
  if (out.present.some(x => x.name === 'openspec') && deps.copies) {
    const w = copiesWarning('OpenSpec', deps.copies('openspec'));
    if (w) out.warnings.push(w);
  }
  const enabled = deps.userSettings()?.enabledPlugins ?? {};
  for (const e of registry.tools ?? []) {
    if (e.scope !== 'project') continue;
    for (const [id, on] of Object.entries(enabled)) {
      if (!on || (e.plugin ? id !== e.plugin : id.split('@')[0] !== e.name)) continue;
      // The kit runs /kit:start, so it must reach every kit project before the user-level install goes (design D3).
      out.warnings.push(id === KIT_PLUGIN
        ? `${id} is enabled in ~/.claude/settings.json (user scope). Kit rule: the kit is installed per project. Move it in this order: first install it per project in each project set up with the kit (\`claude plugin install ${id} --scope project\` in its folder, or /kit:start there), then remove the user-level install with \`claude plugin uninstall ${id} --scope user\`.`
        : `${id} is enabled in ~/.claude/settings.json (user scope). Kit rule: project-scope tools are enabled per project only. Move it: remove it there and run /kit:start in the projects that need it.`);
    }
  }
  return out;
}

/**
 * Apply: install each missing machine tool (or only `only`), one at a time; a failure never stops the rest.
 * Re-plans first, so anything already present is never reinstalled (idempotent).
 */
export function apply(registry, { only = [], deps = defaultDeps() } = {}) {
  const p = plan(registry, deps);
  const todo = p.missing.filter(m => !only.length || only.includes(m.name));
  const result = { installed: [], failed: [], present: p.present.map(x => x.name), skipped: p.skipped.map(x => x.name), warnings: p.warnings };
  for (const m of todo) {
    if (!m.install) { result.failed.push({ name: m.name, error: `no install command for ${deps.platform}`, hint: 'add install.' + deps.platform + ' to the registry entry' }); continue; }
    // Homebrew is a platform prerequisite, never installed by the kit (spec: tool-setup "Missing Homebrew").
    if (deps.platform !== 'win32' && /^brew\s/.test(m.install) && !deps.hasBrew?.()) {
      result.failed.push({ name: m.name, error: 'Homebrew is not installed', hint: BREW_HINT });
      continue;
    }
    const r = deps.run(m.install);
    const entry = registry.tools.find(t => t.name === m.name);
    const after = r.status === 0 ? isPresent(entry, deps) : { present: false };
    if (r.status === 0 && after.present) result.installed.push(m.name);
    else result.failed.push({
      name: m.name,
      error: firstLine(r.stderr) || firstLine(r.stdout) || (r.status === 0 ? 'installed, but the check still fails (open a new terminal so PATH refreshes, then re-run)' : `exit ${r.status}`),
      hint: `run it yourself: ${m.install}`,
    });
  }
  return result;
}

export function formatPlan(p) {
  const lines = [];
  for (const m of p.missing) lines.push(`  MISSING  ${m.name.padEnd(24)} -> ${m.install ?? '(no install command)'}`);
  for (const m of p.present) lines.push(`  ok       ${m.name.padEnd(24)} ${m.detail}`);
  for (const m of p.skipped) lines.push(`  skip     ${m.name.padEnd(24)} ${m.reason}`);
  for (const w of p.warnings) lines.push(`  WARNING  ${w}`);
  lines.push(p.missing.length ? `\n${p.missing.length} to install.` : '\nNothing to do: every machine tool is present.');
  return lines.join('\n');
}

export function formatResult(r) {
  const lines = [];
  for (const n of r.installed) lines.push(`  installed  ${n}`);
  for (const f of r.failed) lines.push(`  FAILED     ${f.name}: ${f.error}\n             fix: ${f.hint}`);
  for (const n of r.present) lines.push(`  present    ${n}`);
  for (const w of r.warnings) lines.push(`  WARNING    ${w}`);
  lines.push(!r.installed.length && !r.failed.length ? '\nNothing to do: every machine tool is present.' : `\n${r.installed.length} installed, ${r.failed.length} failed.`);
  return lines.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...rest] = process.argv.slice(2);
  const json = rest.includes('--json');
  const ri = rest.indexOf('--registry');
  const registryFile = ri >= 0 ? rest[ri + 1] : undefined;
  const names = rest.filter((a, i) => !a.startsWith('--') && !(ri >= 0 && i === ri + 1));
  const registry = loadRegistry(registryFile);
  if (cmd === 'plan') {
    const p = plan(registry);
    console.log(json ? JSON.stringify(p, null, 2) : formatPlan(p));
  } else if (cmd === 'apply') {
    const r = apply(registry, { only: names });
    console.log(json ? JSON.stringify(r, null, 2) : formatResult(r));
    process.exit(r.failed.length ? 1 : 0);
  } else {
    console.error('usage: node setup.mjs plan|apply [--json] [name...]');
    process.exit(2);
  }
}
