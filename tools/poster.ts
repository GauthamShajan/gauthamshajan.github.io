/**
 * Makes the pictures that come from the scene: public/ribbon.webp, shown where 3D is not
 * available, and public/share.png for link previews. Run it after changing the models.
 */
import { writeFileSync } from 'node:fs';
import { allowSoftwareRendering, openSite } from './browser.ts';

const { browser, url, close } = await openSite();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  reducedMotion: 'reduce',
});
await page.addInitScript(allowSoftwareRendering);
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.screenshot({ path: 'public/share.png' });

await page.addStyleTag({ content: 'body { background: none; } body * { visibility: hidden; } .stage canvas { visibility: visible; } .stage { position: fixed !important; inset: 0 auto auto 0; width: 900px; height: 900px; margin: 0 !important; }' });
await page.setViewportSize({ width: 900, height: 900 });
await page.waitForTimeout(500);
const shot = await page.locator('.stage canvas').screenshot({ omitBackground: true });
const webp = await page.evaluate(async (base64) => {
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d')!.drawImage(image, 0, 0);
  return canvas.toDataURL('image/webp', 0.82).split(',')[1];
}, shot.toString('base64'));
writeFileSync('public/ribbon.webp', Buffer.from(webp, 'base64'));
await close();
