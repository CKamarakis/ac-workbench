// Reads a JSON object out of a command's output (health review: next.mjs and start-plan.mjs read it two ways).
// The object starts on its own line, so a banner line before it that contains `{` is skipped. Lines after it (an npm
// or OpenSpec notice) are cut off at the object's closing `}` line. Returns null when there is no readable object.
export function jsonFromOutput(out) {
  const s = String(out ?? '');
  const at = s.search(/^\{/m);
  if (at < 0) return null;
  const rest = s.slice(at);
  try { return JSON.parse(rest); } catch { /* text after the object */ }
  const end = rest.search(/\n\}[ \t]*(\r?\n|$)/);
  if (end < 0) return null;
  try { return JSON.parse(rest.slice(0, end + 2)); } catch { return null; }
}
