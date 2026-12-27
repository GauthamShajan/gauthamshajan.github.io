import { chromium } from 'playwright-core';
import { preview } from 'vite';

/** Serves dist/ and opens a browser. Set CHROME_PATH if Chrome is not installed in the usual place. */
export async function openSite() {
  const server = await preview({ preview: { port: 4179 }, logLevel: 'warn' });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    channel: process.env.CHROME_PATH ? undefined : 'chrome',
  });
  return {
    browser,
    url: server.resolvedUrls!.local[0],
    close: async () => { await browser.close(); await server.close(); },
  };
}

/** The page refuses software rendering. These tools have to allow it, for machines without a GPU. */
export const allowSoftwareRendering = () => {
  const original = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
    return original.call(this, type, { ...options, failIfMajorPerformanceCaveat: false });
  } as typeof HTMLCanvasElement.prototype.getContext;
};
