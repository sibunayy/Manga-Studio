import { test, expect } from '@playwright/test';
import { penStroke, pointer } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';
const strokes = (page: import('@playwright/test').Page) =>
  page.evaluate(() => JSON.parse(document.querySelector('[data-testid=harness]')!.getAttribute('data-strokes')!));

test.beforeEach(async ({ page }) => {
  await page.goto('/?harness=canvas');
  await page.waitForSelector(CANVAS);
});

test('pen stroke adds one stroke', async ({ page }) => {
  await penStroke(page, CANVAS, 100, 100, 300, 200);
  const s = await strokes(page);
  expect(s.length).toBe(1);
  expect(s[0].points.length).toBeGreaterThan(2);
});

test('touch during a pen stroke neither draws nor ends the pen stroke', async ({ page }) => {
  await pointer(page, CANVAS, 'pointerdown', 100, 100, 'pen');
  await pointer(page, CANVAS, 'pointermove', 150, 120, 'pen');
  await pointer(page, CANVAS, 'pointerdown', 400, 400, 'touch');
  await pointer(page, CANVAS, 'pointermove', 420, 420, 'touch');
  await pointer(page, CANVAS, 'pointerup', 420, 420, 'touch');
  await pointer(page, CANVAS, 'pointermove', 200, 140, 'pen');
  await pointer(page, CANVAS, 'pointerup', 200, 140, 'pen');
  const s = await strokes(page);
  expect(s.length).toBe(1);
  expect(s[0].points.length).toBe(3);
});

test('rotating viewport keeps stroke count and normalised points', async ({ page }) => {
  await penStroke(page, CANVAS, 100, 100, 300, 200);
  const before = await strokes(page);
  const vp = page.viewportSize()!;
  await page.setViewportSize({ width: vp.height, height: vp.width });
  await page.waitForTimeout(100);
  expect(await strokes(page)).toEqual(before);
  const pixels = await page.evaluate((sel) => {
    const c = document.querySelector(sel) as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
  }, CANVAS);
  expect(pixels).toBeGreaterThan(0);
});

test('canvas backing width equals css width × devicePixelRatio', async ({ page }) => {
  const r = await page.evaluate((sel) => {
    const c = document.querySelector(sel) as HTMLCanvasElement;
    return { w: c.width, css: c.getBoundingClientRect().width, dpr: window.devicePixelRatio };
  }, CANVAS);
  expect(r.w).toBe(Math.round(r.css * r.dpr));
});

test('exported png leaves out ghost layers', async ({ page }) => {
  await page.goto('/?harness=canvas&ghost=1');
  await page.waitForSelector(CANVAS);
  const inked = await page.evaluate(async () => {
    const blob = await (window as unknown as { __toPng: () => Promise<Blob> }).__toPng();
    const bmp = await createImageBitmap(blob);
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    // the export is flattened onto the paper, so ink is any pixel darker than it
    for (let i = 0; i < d.length; i += 4) if (d[i] < 230) n++;
    return n;
  });
  expect(inked).toBe(0);
});

test.describe('in system dark mode', () => {
  test.use({ colorScheme: 'dark' });

  test('page stays natural white and strokes export black on it', async ({ page }) => {
    await penStroke(page, CANVAS, 100, 100, 300, 200);
    const bg = await page.evaluate((sel) => getComputedStyle(document.querySelector(sel)!).backgroundColor, CANVAS);
    expect(bg).toBe('rgb(248, 246, 241)');
    const px = await page.evaluate(async () => {
      const blob = await (window as unknown as { __toPng: () => Promise<Blob> }).__toPng();
      const bmp = await createImageBitmap(blob);
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let darkest = 255;
      for (let i = 0; i < d.length; i += 4) darkest = Math.min(darkest, d[i] + d[i + 1] + d[i + 2]);
      return { corner: [d[0], d[1], d[2], d[3]], darkest };
    });
    expect(px.corner).toEqual([248, 246, 241, 255]);
    expect(px.darkest).toBeLessThan(30);
  });
});
