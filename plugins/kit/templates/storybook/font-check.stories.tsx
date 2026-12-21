// The kit's font check (component-page design D4; spec: design-system "The page looks like the app"). It fails when the
// page shows a font other than the app's, for its text or its headings, for example when the app's fonts don't reach
// Storybook. /kit:design-system fills in APP_FONTS with the first family of the font the app's stylesheet gives its
// text and its headings. '__APP_FONT__' means it couldn't: put the font's name there.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

const APP_FONTS = { text: '__APP_FONT__', heading: '__APP_FONT__' };

const meta = { title: 'Design system/Font check', tags: ['!autodocs'] } satisfies Meta;
export default meta;

const firstFamily = (el: Element) => getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');

export const AppFont: StoryObj = {
  render: () => (
    <div>
      <h1 data-testid="heading-sample">A heading in the app's font</h1>
      <p data-testid="font-sample">The quick brown fox jumps over the lazy dog</p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const [kind, id] of [['text', 'font-sample'], ['heading', 'heading-sample']] as const) {
      const shown = firstFamily(canvasElement.querySelector(`[data-testid="${id}"]`) as HTMLElement);
      await expect(shown, `the page shows "${shown}" for ${kind}, the app uses "${APP_FONTS[kind]}"`).toBe(APP_FONTS[kind]);
    }
  },
};
