/**
 * Makes the pictures that come from the scene: public/ribbon.webp, shown where 3D is not
 * available, public/logo.webp for the header on small screens, and public/share.png for link
 * previews. Run it after changing the models.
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
const [webp, logo] = await page.evaluate(async (base64) => {
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d')!;
  context.drawImage(image, 0, 0);

  // The header logo is the same picture without its empty edges, for a 34 px high slot.
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  let left = width, top = height, right = 0, bottom = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 8) continue;
    const x = ((i - 3) / 4) % width, y = Math.floor((i - 3) / 4 / width);
    left = Math.min(left, x); right = Math.max(right, x + 1);
    top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
  }
  const small = document.createElement('canvas');
  small.height = 136;
  small.width = Math.round((136 * (right - left)) / (bottom - top));
  const pen = small.getContext('2d')!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(image, left, top, right - left, bottom - top, 0, 0, small.width, small.height);
  return [canvas, small].map((c) => c.toDataURL('image/webp', 0.82).split(',')[1]);
}, shot.toString('base64'));
writeFileSync('public/ribbon.webp', Buffer.from(webp, 'base64'));
writeFileSync('public/logo.webp', Buffer.from(logo, 'base64'));
await close();
