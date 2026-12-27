/**
 * Compares the real scene with the same scene plus 10 more objects, on a phone-sized page.
 * Every frame waits for the renderer to finish, so on a machine without a GPU the times are
 * those of software rendering: far slower than a phone, but fair for comparing the two.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync } from 'node:fs';
import { allowSoftwareRendering, openSite } from './browser.ts';

const run = (...args: string[]) => execFileSync('node', args, { encoding: 'utf8' });
rmSync('.stress/models', { recursive: true, force: true });
cpSync('scene/models', '.stress/models', { recursive: true });
run('tools/make-test-ribbons.ts', '--out', '.stress/models', '--count', '10');
console.log(run('scene/build-scene.ts', '--models', '.stress/models', '--out', '.stress/scene.bin').trim());

/** Times each draw call and counts them per frame. */
const instrument = () => {
  const stats = { draws: 0, triangles: 0, times: [] as number[], frames: new Set<number>() };
  Object.assign(window, { stats });
  const draw = WebGL2RenderingContext.prototype.drawElements;
  const pixel = new Uint8Array(4);
  WebGL2RenderingContext.prototype.drawElements = function (mode, count, type, offset) {
    const start = performance.now();
    draw.call(this, mode, count, type, offset);
    this.readPixels(0, 0, 1, 1, this.RGBA, this.UNSIGNED_BYTE, pixel);
    stats.times.push(performance.now() - start);
    stats.draws++;
    stats.triangles = Math.max(stats.triangles, count / 3);
    stats.frames.add(Number(document.timeline.currentTime));
  };
};

const { browser, url, close } = await openSite();
for (const [label, file] of [['as built', 'dist/scene.bin'], ['plus 10', '.stress/scene.bin']]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await page.addInitScript(allowSoftwareRendering);
  await page.addInitScript(instrument);
  await page.route('**/scene.bin', (route) => route.fulfill({ body: readFileSync(file) }));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => (window as any).stats.draws > 0);
  await page.mouse.move(200, 250);
  await page.mouse.down();
  for (let i = 0; i < 60; i++) await page.mouse.move(200 + Math.sin(i / 6) * 120, 250);
  await page.mouse.up();
  await page.waitForTimeout(5000);
  const settled = await page.evaluate(() => (window as any).stats.draws);
  await page.waitForTimeout(1500);
  const result = await page.evaluate(() => {
    const { draws, triangles, times, frames } = (window as any).stats;
    const sorted = [...times].sort((a: number, b: number) => a - b);
    const canvas = document.querySelector('canvas')!;
    return {
      triangles, frames: frames.size, drawsPerFrame: draws / frames.size, draws,
      medianMs: +sorted[sorted.length >> 1].toFixed(1),
      canvas: `${canvas.width}x${canvas.height}`,
    };
  });
  console.log(label, { ...result, drawsWhileStill: result.draws - settled });
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${label.replace(' ', '-')}.png` });
  await page.close();
}
await close();
