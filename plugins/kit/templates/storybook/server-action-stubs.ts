// The kit's server action stubs for the component page (component-page trial, 2026-12-21). Copied to .storybook/ by
// /kit:design-system and added to main.ts's viteFinal. Under Next, a "use server" file runs on the server and the
// browser gets a stub that calls it. Storybook would bundle the real code, database and all, which can't load in a
// browser. This gives the page the same kind of stub: every exported function is there, and fails if a story calls it.
import type { Plugin } from 'vite';

const USE_SERVER = /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*["']use server["']/;
const EXPORTED = /export\s+(?:async\s+)?(?:function|const|let)\s+([A-Za-z_$][\w$]*)/g;

/** The stub module for a "use server" file, or null for any other file. Pure, so it's tested without Vite. */
export function stubServerActions(code: string, id: string): string | null {
  const file = id.split('?')[0].replace(/\\/g, '/');
  if (file.includes('/node_modules/') || !/\.(ts|tsx|js|jsx|mjs)$/.test(file)) return null;
  if (!USE_SERVER.test(code)) return null;
  const names = [...code.matchAll(EXPORTED)].map(m => m[1]);
  return names.map(n => `export async function ${n}() { throw new Error('${n} is a server action: it does not run on the component page.'); }`).join('\n') || 'export {};';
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
