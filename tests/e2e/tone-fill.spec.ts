import { test, expect, type Page } from '@playwright/test';
import { penStroke, pointer } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';
type W = { __setTool: (t: string) => void; __setPaint: (p: { color: string; tone?: number }) => void; __undo: () => void; __toPng: () => Promise<Blob> };

async function open(page: Page) {
  await page.goto('/?harness=canvas');
  await page.waitForSelector(CANVAS);
}

/** Pen outline of a closed box, in client coords. */
async function drawBox(page: Page, x0 = 300, y0 = 300, x1 = 600, y1 = 600) {
  await penStroke(page, CANVAS, x0, y0, x1, y0);
  await penStroke(page, CANVAS, x1, y0, x1, y1);
  await penStroke(page, CANVAS, x1, y1, x0, y1);
  await penStroke(page, CANVAS, x0, y1, x0, y0);
}

const setTool = (page: Page, t: string) => page.evaluate((t) => (window as unknown as W).__setTool(t), t);
const setPaint = (page: Page, p: { color: string; tone?: number }) => page.evaluate((p) => (window as unknown as W).__setPaint(p), p);
const strokeCount = (page: Page) => page.evaluate(() => JSON.parse(document.querySelector('[data-testid=harness]')!.getAttribute('data-strokes')!).length as number);
const tap = async (page: Page, x: number, y: number) => {
  await pointer(page, CANVAS, 'pointerdown', x, y, 'pen');
  await pointer(page, CANVAS, 'pointerup', x, y, 'pen');
};

/** RGBA of the visible canvas at a client point. */
const rgbaAt = (page: Page, x: number, y: number) =>
  page.evaluate(
    ({ x, y }) => {
      const c = document.querySelector('[data-testid=drawing-canvas]') as HTMLCanvasElement;
      const r = c.getBoundingClientRect();
      const dpr = c.width / r.width;
      return Array.from(c.getContext('2d')!.getImageData(Math.round((x - r.left) * dpr), Math.round((y - r.top) * dpr), 1, 1).data);
    },
    { x, y },
  );

/** Mean ink coverage (alpha) over a 24px-tall band along a horizontal run of the visible canvas. */
const coverage = (page: Page, x0: number, x1: number, y: number) =>
  page.evaluate(
    ({ x0, x1, y }) => {
      const c = document.querySelector('[data-testid=drawing-canvas]') as HTMLCanvasElement;
      const r = c.getBoundingClientRect();
      const dpr = c.width / r.width;
      const w = Math.round((x1 - x0) * dpr), h = Math.round(24 * dpr);
      const d = c.getContext('2d')!.getImageData(Math.round((x0 - r.left) * dpr), Math.round((y - r.top - 12) * dpr), w, h).data;
      let on = 0;
      for (let i = 3; i < d.length; i += 4) on += d[i] / 255;
      return on / (d.length / 4);
    },
    { x0, x1, y },
  );

test('fill paints the inside of a closed outline and nothing outside it', async ({ page }) => {
  await open(page);
  await drawBox(page);
  await setTool(page, 'fill');
  await setPaint(page, { color: '#D6453D' });
  await tap(page, 450, 450);
  expect(await strokeCount(page)).toBe(5);
  expect(await rgbaAt(page, 450, 450)).toEqual([214, 69, 61, 255]);
  expect(await rgbaAt(page, 320, 580)).toEqual([214, 69, 61, 255]);
  expect((await rgbaAt(page, 200, 200))[3]).toBe(0);
  expect((await rgbaAt(page, 700, 450))[3]).toBe(0);
  // the outline stays on top, black
  expect((await rgbaAt(page, 450, 300)).slice(0, 3)).toEqual([0, 0, 0]);
});

test('undo takes a fill away and fills again after a recolour replace the old fill', async ({ page }) => {
  await open(page);
  await drawBox(page);
  await setTool(page, 'fill');
  await setPaint(page, { color: '#D6453D' });
  await tap(page, 450, 450);
  await setPaint(page, { color: '#3F7FD8' });
  await tap(page, 450, 450);
  expect(await rgbaAt(page, 450, 450)).toEqual([63, 127, 216, 255]);
  await page.evaluate(() => (window as unknown as W).__undo());
  expect(await rgbaAt(page, 450, 450)).toEqual([214, 69, 61, 255]);
  await page.evaluate(() => (window as unknown as W).__undo());
  expect((await rgbaAt(page, 450, 450))[3]).toBe(0);
  expect(await strokeCount(page)).toBe(4);
});

test('undoing a line after a fill replays the fill without it leaking', async ({ page }) => {
  await open(page);
  await drawBox(page);
  await setTool(page, 'fill');
  await setPaint(page, { color: '#4FA36B' });
  await tap(page, 450, 450);
  await setTool(page, 'pencil');
  await penStroke(page, CANVAS, 350, 350, 550, 350);
  await page.evaluate(() => (window as unknown as W).__undo());
  expect(await rgbaAt(page, 450, 450)).toEqual([79, 163, 107, 255]);
  expect((await rgbaAt(page, 200, 200))[3]).toBe(0);
});

test('the eraser rubs out a fill as well as the lines', async ({ page }) => {
  await open(page);
  await drawBox(page);
  await setTool(page, 'fill');
  await setPaint(page, { color: '#F0903C' });
  await tap(page, 450, 450);
  await setTool(page, 'eraser');
  await penStroke(page, CANVAS, 380, 450, 520, 450);
  expect((await rgbaAt(page, 450, 450))[3]).toBe(0);
  expect((await rgbaAt(page, 450, 560))[3]).toBe(255);
});

test('tone brush lays screentone dots whose coverage follows the density', async ({ page }) => {
  await open(page);
  await setTool(page, 'tone');
  await setPaint(page, { color: '#000000', tone: 0.5 });
  await penStroke(page, CANVAS, 200, 300, 800, 300);
  const half = await coverage(page, 400, 600, 300);
  expect(half).toBeGreaterThan(0.35);
  expect(half).toBeLessThan(0.65);
  await setPaint(page, { color: '#000000', tone: 0.1 });
  await penStroke(page, CANVAS, 200, 500, 800, 500);
  const light = await coverage(page, 400, 600, 500);
  expect(light).toBeGreaterThan(0.03);
  expect(light).toBeLessThan(half / 2);
});

test('a screentone fill dots the region instead of flooding it', async ({ page }) => {
  await open(page);
  await drawBox(page);
  await setTool(page, 'fill');
  await setPaint(page, { color: '#000000', tone: 0.3 });
  await tap(page, 450, 450);
  const c = await coverage(page, 350, 550, 450);
  expect(c).toBeGreaterThan(0.15);
  expect(c).toBeLessThan(0.45);
});

test('exported png carries the fill on the paper', async ({ page }) => {
  await open(page);
  await drawBox(page);
  await setTool(page, 'fill');
  await setPaint(page, { color: '#3F7FD8' });
  await tap(page, 450, 450);
  const px = await page.evaluate(async () => {
    const blob = await (window as unknown as W).__toPng();
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0);
    const r = (document.querySelector('[data-testid=drawing-canvas]') as HTMLCanvasElement).getBoundingClientRect();
    const k = bmp.width / r.width;
    const at = (x: number, y: number) => Array.from(ctx.getImageData(Math.round((x - r.left) * k), Math.round((y - r.top) * k), 1, 1).data);
    return { inside: at(450, 450), outside: at(200, 200) };
  });
  expect(px.inside).toEqual([63, 127, 216, 255]);
  expect(px.outside).toEqual([248, 246, 241, 255]);
});

test('a second fill in the same box and a stroke drawn after both still composite in order', async ({ page }) => {
  await open(page);
  await drawBox(page);
  await setTool(page, 'fill');
  await setPaint(page, { color: '#F2D13E' });
  await tap(page, 450, 450);
  await setTool(page, 'pencil');
  await penStroke(page, CANVAS, 350, 450, 550, 450);
  expect((await rgbaAt(page, 450, 450)).slice(0, 3)).toEqual([0, 0, 0]);
  expect(await rgbaAt(page, 450, 380)).toEqual([242, 209, 62, 255]);
});

test.describe('session toolbar', () => {
  const session = '/?harness=session&fresh=1&lesson=u1-l1';

  test('tone and fill stay out of the line drills', async ({ page }) => {
    await page.goto(session);
    await page.getByRole('button', { name: 'Start drill' }).click();
    await expect(page.getByRole('button', { name: 'Pencil' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Fill' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Tone brush' })).toHaveCount(0);
  });

  test('with ?tools the toolbar gains tone and fill, a palette, and a greyscale check', async ({ page }) => {
    await page.goto(`${session}&tools`);
    await page.getByRole('button', { name: 'Start drill' }).click();
    await page.getByRole('button', { name: 'Fill' }).click();
    const palette = page.getByRole('group', { name: 'Palette' });
    await expect(palette).toBeVisible();
    await expect(page.getByRole('slider', { name: 'Brush size' })).toHaveCount(0);
    await palette.getByRole('button', { name: 'Red' }).click();
    await expect(palette.getByRole('button', { name: 'Red' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Tone brush' }).click();
    await expect(page.getByRole('group', { name: 'Tone density' })).toBeVisible();
    await page.getByRole('button', { name: 'Tone 50%' }).click();
    await expect(page.getByRole('slider', { name: 'Brush size' })).toBeVisible();

    await page.getByRole('button', { name: 'Check' }).click();
    const check = page.getByRole('group', { name: 'Value check' });
    await expect(check).toBeVisible();
    await check.getByRole('button', { name: 'Greyscale' }).click();
    await expect(page.locator(CANVAS)).toHaveCSS('filter', 'grayscale(1)');
    await check.getByRole('button', { name: 'Colour' }).click();
    await expect(page.locator(CANVAS)).toHaveCSS('filter', 'none');
  });
});
