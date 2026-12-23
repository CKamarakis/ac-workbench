// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- .storybook is outside tsconfig's include, so the ?raw type needs this
/// <reference path="./raw.d.ts" />
// One home for component descriptions: DESIGN.md, read when the page builds. Each story's meta asks for its entry with
// designSection('<entry name>'), so no description is written twice (component-page design D2).
import designMd from '../DESIGN.md?raw';
import { sectionOf } from './design-md-section';

export const designSection = (name: string): string => sectionOf(designMd, name);
