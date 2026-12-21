// The kit's font check (component-page design D4; spec: design-system "The page looks like the app"). It fails when the
// page shows a font other than the app's, for example when the root layout's next/font setup doesn't reach Storybook.
// /kit:design-system fills in APP_FONT with the first font family the app's root layout loads.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

const APP_FONT = '__APP_FONT__';

const meta = { title: 'Design system/Font check', tags: ['!autodocs'] } satisfies Meta;
export default meta;

export const AppFont: StoryObj = {
  render: () => <p data-testid="font-sample">The quick brown fox jumps over the lazy dog</p>,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('[data-testid="font-sample"]') as HTMLElement;
    const first = getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
    await expect(first, `the page shows "${first}", the app uses "${APP_FONT}"`).toBe(APP_FONT);
  },
};
