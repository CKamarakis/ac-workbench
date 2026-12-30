// Lane map: one owning tool (and skill) per workflow phase, from the registry (design D6; spec: skill-routing).
// Zero dependencies. Usage: node lanes.mjs [registry.json] [--block]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACTIVE = ['adopted', 'trial'];
const RANK = { adopted: 2, trial: 1 };
export const BLOCK_START = '<!-- kit:routing:start -->';
export const BLOCK_END = '<!-- kit:routing:end -->';

const asList = v => (Array.isArray(v) ? v : v == null ? [] : [v]);

/**
 * Owner rule per phase, among active (adopted|trial) entries that list the phase:
 *   1. a claimant that lists another claimant under `overlaps` defers to it
 *   2. among the rest, adopted beats trial
 *   3. still more than one -> conflict (owner null); none -> unowned
 * Deferring claimants are kept as `alternatives`.
 */
export function laneMap(registry) {
  const active = (registry.tools ?? []).filter(t => ACTIVE.includes(t.status));
  const lanes = (registry.phases ?? []).map(phase => {
    const claimants = active.filter(t => asList(t.phases).includes(phase));
    const names = new Set(claimants.map(t => t.name));
    let rest = claimants.filter(t => !asList(t.overlaps).some(o => names.has(o) && o !== t.name));
    if (rest.length > 1) {
      const top = Math.max(...rest.map(t => RANK[t.status]));
      rest = rest.filter(t => RANK[t.status] === top);
    }
    const owner = rest.length === 1 ? rest[0] : null;
    const view = t => ({ name: t.name, status: t.status, skill: t.skills?.[phase] ?? null });
    return {
      phase,
      owner: owner ? view(owner) : null,
      alternatives: claimants.filter(t => t !== owner && !rest.includes(t)).map(view),
      conflict: rest.length > 1 ? rest.map(t => t.name) : [],
    };
  });
  const skip = active.flatMap(t => asList(t.skip_skills).map(s => ({ tool: t.name, skill: s })));
  return {
    lanes,
    unowned: lanes.filter(l => !l.owner && !l.conflict.length).map(l => l.phase),
    conflicts: lanes.filter(l => l.conflict.length).map(l => ({ phase: l.phase, tools: l.conflict })),
    skip,
  };
}

export function formatLanes(map) {
  const w = Math.max(5, ...map.lanes.map(l => l.phase.length));
  const lines = ['Lane map (phase -> owner: skill)'];
  for (const l of map.lanes) {
    const own = l.owner ? `${l.owner.name}${l.owner.status === 'trial' ? ' (trial)' : ''}: ${l.owner.skill ?? '(no skill recorded)'}`
      : l.conflict.length ? `CONFLICT: ${l.conflict.join(', ')}` : 'unowned';
    const alt = l.alternatives.length ? `   [alt: ${l.alternatives.map(a => a.name).join(', ')}]` : '';
    lines.push(`  ${l.phase.padEnd(w)}  ${own}${alt}`);
  }
  return lines.join('\n');
}

/** Knowledge folder and the Ready-PRD handoff to the proposal step (spec: project-starter, prd-authoring). */
export function knowledgeSection(dir) {
  const k = dir.replace(/\\/g, '/').replace(/\/+$/, '');
  return [
    '### Knowledge and PRDs',
    '',
    `- Notes, PRDs and assets live in \`${k}/\` (\`notes/\`, \`prds/\`, \`assets/\`). Never read \`${k}/archive/\`. Capture with \`/kit:capture\`, write PRDs with \`/kit:prd\`.`,
    // flexible-handoffs D2: one PRD as input, a default plus a question, never a blocker.
    `- \`/openspec-propose\`: take one PRD from \`${k}/prds/\` as the main input: the one the user names, else the most recently updated one with no \`change\` (say which, and name the others so the user can switch). If none fits what the user asked, ask. A PRD that isn't \`Ready\` gets a one-line note, never a stop. Add this line to the proposal: \`PRD: ${k}/prds/<slug>.md @ <commit>\`, where the commit is \`git log -1 --format=%h -- <file>\`, or \`uncommitted\` if the file has uncommitted changes. When the change should start only after other open changes are merged, offer to add the line \`Waits for: <change>, <change>\`: \`/kit:next\` and \`/kit:status\` then say when they are.`,
    // prd-parts D7 (spec: prd-authoring "Proposal from a part").
    `- A PRD can be split into parts: \`${k}/prds/<slug>/<part>.md\` with \`part-of: <slug>\`. Propose from a part, never from a parent that has parts. From a part, add a second line: \`PRD parent: ${k}/prds/<slug>.md @ <commit>\` (its commit read the same way), and the \`change\` and \`Building\` offer below goes to the part.`,
    "- After the proposal exists, offer to set the PRD's `change` to the change name and its status to `Building`. Change nothing in the PRD without a yes.",
    // explore-stage D5 (spec skill-routing "Explore rule in the routing block").
    `- Explore: a flow starts at \`/openspec-explore\` (capture only saves ideas). Notes are input an explore reads, never a step of their own. At the end of an explore that decided something or raised a question, save or update its explore record (\`${k}/explore/<slug>.md\`) with \`/kit:explore-record\` by default, without asking, and show what was written; the user can drop it. \`/kit:next\` and \`/kit:prd\` read these records.`,
    // mockups-while-planning D1-D3 (spec skill-routing "Mockups while planning").
    '- Mockups while planning: during `/openspec-explore`, `/kit:prd` or `/openspec-propose`, when a layout is hard to picture (several parts whose placement matters, or two layouts that could be meant), offer once a rough mockup, and make it on a yes or when the user asks ("show me how it would look"). Plain HTML and CSS, "Rough mockup" at the top. Write it to `<git-dir>/kit-mockup.html`, where `<git-dir>` is what `git rev-parse --git-dir` prints (`.git`, or `.git/worktrees/<name>` in a worktree): one file, overwritten each time, never committed. Outside a git repository, use the session scratch folder. Open it (`start "" <path>` in Git Bash or cmd, `Start-Process <path>` in PowerShell, `open` on macOS, `xdg-open` on Linux). Write what was decided into the explore record, the PRD or the design, in words. Never for planning with no screen.',
    // loose-ends D4 (spec skill-routing "Loose ends rule in the routing block").
    `- Loose ends: during a step (\`/openspec-apply-change\`, \`/kit:verify\`, \`/openspec-archive-change\`, or a long chat), collect what you put aside (a check that belongs elsewhere, friction you worked around, debt, a review finding the user kept, cleanup, an idea out of scope). At the end of the step, offer them once as one numbered list through \`/kit:loose-ends\` (\`${k}/loose-ends/\`, one file each); offer "seen again" for one that is already open. Point anything that belongs to a change's decisions, a PRD or the roadmap to that owner instead. Ask nothing when nothing was put aside.`,
  ];
}

/** Library docs rule (followups D5c; spec: skill-routing "Library docs rule"). context7 through npx: no install, no sign-in. */
/** Quality gates (quality-gates spec "Review owners"; build-readiness "Safeguards picked per change"). */
export function qualityGatesSection() {
  return [
    '### Quality gates',
    '',
    '- Spec scenarios: when the PRD has Given/When/Then stories, write the scenarios from them; add a `- **GIVEN**` line whenever a behavior depends on a starting state.',
    '- After planning is complete and before `/openspec-apply-change`, offer `/kit:ready`: it lists gaps, differences, points to confirm and new tools, and asks the decisions in one batch. It warns and never blocks.',
    '- At `/openspec-apply-change`, follow the `## Safeguards` section of the change\'s `design.md`. Worktree chosen: create and set it up from the current branch with `/kit:worktree` (`.claude/worktrees/<change>` on branch `wt/<change>`, with packages, `.env` files and generated types ready), enter it with `EnterWorktree`, give the user its full path, run scripts and CLIs there with literal paths. Save a large review diff in the worktree\'s `.kit-tmp/`, not in `.git`. Claude Code\'s worktree isolation refuses commands it cannot check (seen: heredocs, chained commands with `&&` or `;`, `cd`, commands built from variables), so in the worktree run one simple command per call, write any multi-step script as a file in the scratchpad and run that file, and edit files with the edit tools rather than shell redirects. Archiving in the worktree is fine: `/kit:close` then merges it back (fast-forward only), pushes and removes the worktree and its branch after one question. Without `/kit:close`: After `/kit:verify` offer a fast-forward merge back into the branch, on a yes. Once the merge back succeeds, offer once to remove the worktree and its branch, on a yes: `ExitWorktree`, then remove it with `/kit:worktree`, which never forces. If it refuses (uncommitted or untracked files, a locked file), name what it says and remove nothing by hand. On a no, keep both. Group review chosen (spec review after each task group): when the last task of a `## N.` group in `tasks.md` is done, take that group\'s diff (`git diff <commit at the group\'s start>` plus new files), send it to the `kit:spec-reviewer` agent with the change name and the group\'s title, fix the findings you accept before the next group starts and list the rest for the user, and add one line to `apply.md` under "Group reviews" (group, findings, fixed). An older change whose Safeguards chose subagents: build without subagents or Superpowers, and say that safeguard was replaced by the group review. No Safeguards section: build in the current branch, with no worktree and no group reviews.',
    '- Registration while building: during `/openspec-apply-change`, a component the change\'s `## Reuse` section marks `register` gets its DESIGN.md entry naming its file, and its story when the project has the component page (`design-system.mjs stories`), in the same change. `/kit:verify` catches what slips through. After Impeccable compacted DESIGN.md (`design-system.mjs status` says so), the entry goes into `.impeccable/design-full.md`. When the build edited DESIGN.md and `.impeccable/design.json` exists, offer once at the end to refresh Impeccable\'s companion file with `/impeccable document`, companion only. Never run `impeccable design-sidecar stamp` yourself.',
    '- Visual check (web-ui projects): at the start of `/openspec-apply-change`, load `/kit:visual-check` and run its offer step (`visual.mjs offer`). Only when it says `ask`, ask once whether to run the visual check when the build is done. On a yes, run `/kit:visual-check` after the last task and before `/kit:verify`. The user can ask for it at any time ("check how it looks").',
    '- Before `/openspec-archive-change`, run `/kit:verify`. A kit hook blocks the archive until the change has a passing verify report. Failing tests and high-severity security findings block; everything else is advice for the user.',
    '- Right after an archive, tell the user the change is archived and ask once whether to close it now (when OpenSpec offers it by itself, that is the same question). On a yes, run `/kit:close` yourself, so the user has no command to type. On a no, record it with `close.mjs not-now --change <name>` (the kit\'s after-archive message gives the full command) and don\'t ask about that change again. When the user already asked to close, run it without asking. Close does the roadmap, docs page and report, one commit, then one question before merging back, pushing and removing the worktree. "Close and push to <branch>" names the push target.',
    '- Override a blocking item only when the user explicitly asks, with their reason (`/kit:verify` records it).',
    // faster-verify D9, D5 (spec: skill-routing "Test first for bug fixes", "Fix all rule in the routing block").
    '- Test first for bug fixes: when fixing a bug (one the user reports, or a review finding that is a bug), first write a test that fails on the current code, run it and see it fail, then fix the code and see it pass. When a test isn\'t practical (wording, pure layout, a third-party outage), say why instead.',
    '- Fix all means all: when the user says to fix all the findings or loose ends of a round, fix every item or name it with a reason, and check the list item by item before verify runs again (`verify.mjs open` lists the verify findings still open).',
    // project-health-check D10 (spec: skill-routing "Health check offered before a release").
    '- When the user asks to tag or release a version, offer `/kit:health` once before it: a page on the condition of the whole project (warning lights, trends, hotspots), with an AI review only on a yes. On a no, go on without it. Not before every change.',
  ];
}

export function libraryDocsSection() {
  return [
    '### Library docs',
    '',
    '- Before writing code against a library API you are not sure of for the version in this project (check `package.json`), look up current docs: `npx -y ctx7@latest library <name> "<question>"`, then `npx -y ctx7@latest docs <library-id> "<question>"`. No install or sign-in is needed.',
    '- After a build, type or test error that comes from a library (for example "is not exported", "has no exported member"), look up the docs before trying another fix.',
    '- If context7 reports a rate limit, tell the user and continue without it; a free sign-in raises the limit.',
  ];
}

/** The managed CLAUDE.md block (spec: skill-routing "Projects receive routing rules"). */
// openspec-2-migration D4: OpenSpec 2.2's /openspec router also answers these, without the kit's own steps.
export const ROUTER_RULE = [
  "**Tracks (several sessions at once):** each session works on one track, a roadmap milestone or an explore (`/kit:roadmap` shows or sets it). Stay on it: \"next\" means next for this track. The user's word wins at once: a switch, or a fix off the track, goes ahead without stopping or asking for a drift entry, and gets one line with `/kit:roadmap` (`note`), written before the fix is committed so both go in the same commit. When the track has no tasks left, ask the user what to pick.",
  "**Next and status:** \"what's next?\", \"where are we?\" and \"where does this change stand?\" go to `/kit:next` (inside one item) or `/kit:status` (the whole project), not to OpenSpec's `/openspec` router: the kit's answer includes `/kit:ready`, `/kit:verify`, docs and the roadmap. A request for several workflow steps at once (\"verify then archive\") goes to `/kit:next` too, which runs them in order with the kit's own steps. Plain OpenSpec requests (write the next artifact, profiles, how OpenSpec works) can go to `/openspec` or the named OpenSpec skill.",
];

export function routingBlock(map, { kitVersion, knowledgeDir = null, libraryDocs = false, qualityGates = false } = {}) {
  const rows = map.lanes.map(l => {
    const use = l.owner ? (l.owner.skill ? `\`${l.owner.skill}\`` : `${l.owner.name} (no skill recorded)`)
      : l.conflict.length ? `conflict: ${l.conflict.join(' / ')}, ask` : 'no owner yet, ask';
    const alt = l.alternatives.map(a => (a.skill ? `\`${a.skill}\` (${a.name}, ${a.status})` : `${a.name} (${a.status})`)).join('; ');
    return `| ${l.phase} | ${use} | ${alt || '-'} |`;
  });
  const skip = map.skip.length ? map.skip.map(s => `- Don't use ${s.skill.includes(' ') ? s.skill : `\`${s.skill}\``} (${s.tool})`).join('\n') : '- (none)';
  return [
    BLOCK_START,
    `## Workflow routing${kitVersion ? ` (kit ${kitVersion})` : ''}`,
    '',
    'Managed by the kit: edits inside this block are replaced when `/kit:start` re-syncs.',
    'Use one owner per phase. Only switch to an alternative when the change is big or risky, and say so.',
    '',
    '| Phase | Use | Alternative |',
    '|---|---|---|',
    ...rows,
    '',
    '**Skip:**',
    skip,
    '',
    ...ROUTER_RULE,
    ...(knowledgeDir ? ['', ...knowledgeSection(knowledgeDir)] : []),
    ...(libraryDocs ? ['', ...libraryDocsSection()] : []),
    ...(qualityGates ? ['', ...qualityGatesSection()] : []),
    BLOCK_END,
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const file = args.find(a => !a.startsWith('--')) ?? path.join(KIT, 'data', 'toolkit.json');
  const map = laneMap(JSON.parse(fs.readFileSync(file, 'utf8')));
  if (args.includes('--block')) {
    const version = JSON.parse(fs.readFileSync(path.join(KIT, '.claude-plugin', 'plugin.json'), 'utf8')).version;
    console.log(routingBlock(map, { kitVersion: version, knowledgeDir: 'knowledge', libraryDocs: true, qualityGates: true }));
  } else console.log(formatLanes(map));
}
