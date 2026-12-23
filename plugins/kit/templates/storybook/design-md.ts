// One home for component descriptions: DESIGN.md, read when the page builds. Each story's meta asks for its entry with
// designSection('<entry name>'), so no description is written twice (component-page design D2).
// After Impeccable compacts DESIGN.md, its full text is in .impeccable/design-full.md. Both are read with Vite's glob: a
// file that isn't there is left out instead of failing the build, and no ?raw type declaration is needed, which would
// clash with Vite's own (impeccable-design-md design D4, checked on Vite 8.3.5).
import { fullText, sectionOf } from './design-md-section';

// import.meta.glob is Vite's. Its types are loaded in some projects and not others, so the check is off for these lines.
// One pattern per glob: with both in one list, Vite 8.3.5 left out the file in the .impeccable folder.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const design: Record<string, string> = import.meta.glob<string>('../DESIGN.md', { query: '?raw', import: 'default', eager: true });
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const full: Record<string, string> = import.meta.glob<string>('../.impeccable/design-full.md', { query: '?raw', import: 'default', eager: true });

export const designSection = (name: string): string => sectionOf(fullText(Object.values(design)[0] ?? '', full), name);
