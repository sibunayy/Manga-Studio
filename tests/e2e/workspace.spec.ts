import { test, expect, type Page } from '@playwright/test';
import { penStroke } from './helpers';

const VP = '[data-testid=canvas-viewport]';
const CANVAS = '[data-testid=drawing-canvas]';
const PAGE = '[data-testid=page-bounds]';

async function toDrill(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /^(Continue|Try again): / }).click();
  await page.getByRole('button', { name: 'Start drill' }).click();
  await page.waitForSelector(VP);
}

const rect = (page: Page, sel: string) => page.evaluate((s) => {
  const r = document.querySelector(s)!.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}, sel);

test('the workspace is dark grey, the page keeps its paper colour and sits inside it with a gap', async ({ page }) => {
  await toDrill(page);
  const bg = await page.evaluate((s) => getComputedStyle(document.querySelector(s)!).backgroundColor, VP);
  expect(bg).toBe('rgb(42, 43, 48)');
  expect(await page.evaluate((s) => getComputedStyle(document.querySelector(s)!).backgroundColor, CANVAS)).toBe('rgb(248, 246, 241)');
  const vp = await rect(page, VP);
  const pg = await rect(page, PAGE);
  expect(pg.x - vp.x).toBeGreaterThanOrEqual(10);
  expect(pg.y - vp.y).toBeGreaterThanOrEqual(10);
  expect(vp.x + vp.w - (pg.x + pg.w)).toBeGreaterThanOrEqual(10);
  expect(vp.y + vp.h - (pg.y + pg.h)).toBeGreaterThanOrEqual(10);
  await expect(page.getByTestId('workspace-grid')).toBeAttached();
});

test('after a two-finger pan the page edge moves with the view and the grid pattern follows', async ({ page }) => {
  await toDrill(page);
  const before = await rect(page, PAGE);
  const patternBefore = await page.locator('[data-testid=workspace-grid] pattern').getAttribute('patternTransform');
  await page.evaluate(() => {
    const el = document.querySelector('[data-testid=canvas-viewport]')!;
    const ev = (type: string, id: number, x: number, y: number) =>
      el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: id === 1 }));
    ev('pointerdown', 1, 500, 400); ev('pointerdown', 2, 600, 400);
    ev('pointermove', 1, 580, 460); ev('pointermove', 2, 680, 460);
    ev('pointerup', 1, 580, 460); ev('pointerup', 2, 680, 460);
  });
  await expect.poll(async () => Math.round((await rect(page, PAGE)).x - before.x)).toBe(80);
  expect(Math.round((await rect(page, PAGE)).y - before.y)).toBe(60);
  expect(await page.locator('[data-testid=workspace-grid] pattern').getAttribute('patternTransform')).not.toBe(patternBefore);
  // the page's edge is now well inside the workspace, which is dark all round it
  const vp = await rect(page, VP);
  const pg = await rect(page, PAGE);
  expect(pg.x).toBeGreaterThan(vp.x + 60);
});

test('exports hold only the page, even when the view is panned and twisted', async ({ page }) => {
  await page.goto('/?harness=canvas');
  await page.waitForSelector(CANVAS);
  await page.evaluate(() => {
    const el = document.querySelector('[data-testid=canvas-viewport]')!;
    const ev = (type: string, id: number, x: number, y: number) =>
      el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: id === 1 }));
    ev('pointerdown', 1, 400, 300); ev('pointerdown', 2, 500, 300);
    ev('pointermove', 1, 420, 380); ev('pointermove', 2, 560, 440);
    ev('pointerup', 1, 420, 380); ev('pointerup', 2, 560, 440);
  });
  await expect.poll(async () => Number((await page.locator(VP).getAttribute('data-view'))!.split(',')[2])).toBeGreaterThan(0.1);
  const px = await page.evaluate(async () => {
    const c = document.querySelector('[data-testid=drawing-canvas]') as HTMLCanvasElement;
    const w = window as unknown as { __toPng: () => Promise<Blob> };
    const bmp = await createImageBitmap(await w.__toPng());
    const o = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = o.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0);
    const at = (x: number, y: number) => Array.from(ctx.getImageData(x, y, 1, 1).data);
    return { same: bmp.width === c.width && bmp.height === c.height, corners: [at(0, 0), at(bmp.width - 1, 0), at(0, bmp.height - 1), at(bmp.width - 1, bmp.height - 1)] };
  });
  expect(px.same).toBe(true);
  for (const c of px.corners) expect(c).toEqual([248, 246, 241, 255]);
});

test('a pen stroke that starts on the workspace around the page draws nothing', async ({ page }) => {
  await toDrill(page);
  const pg = await rect(page, PAGE);
  const vp = await rect(page, VP);
  // a point in the 12px gap between the workspace edge and the page
  const x = vp.x + 5, y = pg.y + 100;
  await penStroke(page, VP, x, y, x + 3, y + 100);
  await page.waitForTimeout(100);
  expect(await page.getByTestId('session').getAttribute('data-stroke-count')).toBe('0');
  await penStroke(page, CANVAS, pg.x + 100, pg.y + 100, pg.x + 300, pg.y + 100);
  await expect.poll(() => page.getByTestId('session').getAttribute('data-stroke-count')).toBe('1');
});
