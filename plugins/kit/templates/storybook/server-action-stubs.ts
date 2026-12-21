// The kit's server action stubs for the component page (component-page trial, 2026-12-21). Copied to .storybook/ by
// /kit:design-system and added to main.ts's viteFinal. Under Next, a "use server" file runs on the server and the
// browser gets a stub that calls it. Storybook would bundle the real code, database and all, which can't load in a
// browser. This gives the page the same kind of stub: every exported function is there, and fails if a story calls it.
import type { Plugin } from 'vite';

const USE_SERVER = /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*["']use server["']/;
const EXPORTED = /export\s+(?:async\s+)?(?:function\s*\*?|const|let|var)\s+([A-Za-z_$][\w$]*)/g;
const LISTED = /export\s*\{([^}]*)\}/g;
const DEFAULT = /export\s+default\b/;

/** The stub module for a "use server" file, or null for any other file. Pure, so it's tested without Vite. */
export function stubServerActions(code: string, id: string): string | null {
  const file = id.split('?')[0].replace(/\\/g, '/');
  if (file.includes('/node_modules/') || !/\.(ts|tsx|js|jsx|mjs)$/.test(file)) return null;
  if (!USE_SERVER.test(code)) return null;
  // Overloads repeat a name, and `export { a, b as c }` exports c: each exported name gets one stub. Types have none.
  const listed = [...code.matchAll(LISTED)].flatMap(m => m[1].split(',')).map(s => s.trim()).filter(s => s && !s.startsWith('type '))
    .map(s => s.split(/\s+as\s+/).pop()!.trim()).filter(n => /^[A-Za-z_$][\w$]*$/.test(n) && n !== 'default');
  const names = [...new Set([...[...code.matchAll(EXPORTED)].map(m => m[1]), ...listed])];
  const stubs = names.map(n => `export async function ${n}() { throw new Error('${n} is a server action: it does not run on the component page.'); }`);
  if (DEFAULT.test(code)) stubs.push("export default async function () { throw new Error('the default export is a server action: it does not run on the component page.'); }");
  return stubs.join('\n') || 'export {};';
}

export function serverActionStubs(): Plugin {
  return {
    name: 'kit-server-action-stubs',
    enforce: 'pre',
    transform(code, id) {
      const out = stubServerActions(code, id);
      return out === null ? undefined : { code: out, map: null };
    },
  };
}
