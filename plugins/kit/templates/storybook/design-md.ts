// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- .storybook is outside tsconfig's include, so the ?raw type needs this
/// <reference path="./raw.d.ts" />
// One home for component descriptions: DESIGN.md, read when the page builds. Each story's meta asks for its entry with
// designSection('<entry name>'), so no description is written twice (component-page design D2).
import designMd from '../DESIGN.md?raw';
import { fullText, sectionOf } from './design-md-section';

// After Impeccable compacts DESIGN.md, the full text is in .impeccable/design-full.md. A glob, so a project without that
// file still builds (impeccable-design-md design D4, checked on Vite 8.3.5). import.meta.glob is Vite's: its types are
// loaded in some projects and not others, and declaring them here would clash, so the check is off for this one line.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const full: Record<string, string> = import.meta.glob<string>('../.impeccable/design-full.md', { query: '?raw', import: 'default', eager: true });

export const designSection = (name: string): string => sectionOf(fullText(designMd, full), name);
