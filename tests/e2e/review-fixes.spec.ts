import { test, expect } from '@playwright/test';
import { penStroke, pointer } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';

test('startup survives IndexedDB failing', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
  });
  await page.goto('/');
  // Progress is unknown, so Today says so instead of guessing; a lesson can still be started from the Path.
  await expect(page.getByRole('alert')).toContainText("Couldn't load your progress");
  await page.getByRole('button', { name: 'Pick a lesson' }).click();
  await page.getByRole('button', { name: /^Ghosted lines/ }).click();
  await page.getByRole('button', { name: 'Start Ghosted lines' }).click();
  await expect(page.getByRole('button', { name: 'Start drill' })).toBeVisible();
});

test('reload straight after a stroke keeps the stroke', async ({ page }) => {
  await page.goto('/?harness=session&lesson=u2-l1&fresh=1');
  await page.getByRole('button', { name: 'Start drill' }).click();
  await penStroke(page, CANVAS, 120, 300, 320, 420);
  await page.waitForTimeout(300);
  await page.goto('/?harness=session&lesson=u2-l1');
  await page.waitForSelector(CANVAS);
  await expect(page.getByTestId('session')).toHaveAttribute('data-stroke-count', '1');
});

test('opening the steps panel does not resize the drawing area', async ({ page }) => {
  const vp = page.viewportSize()!;
  test.skip(vp.width > vp.height, 'portrait only');
  await page.goto('/?harness=session&lesson=u2-l1&fresh=1');
  const before = (await page.locator(CANVAS).boundingBox())!;
  await page.getByTestId('coach-panel').getByRole('button').first().click();
  const after = (await page.locator(CANVAS).boundingBox())!;
  expect(after.height).toBe(before.height);
  expect(after.width).toBe(before.width);
});

test('strokes near the right edge stay visible after rotating', async ({ page }) => {
  await page.goto('/?harness=canvas');
  await page.waitForSelector(CANVAS);
  const box = (await page.locator(CANVAS).boundingBox())!;
  const vp = page.viewportSize()!;
  // draw in the strip of the long side that the other orientation loses
  await penStroke(page, CANVAS, box.width - 40, box.height - 40, box.width - 10, box.height - 10);
  await page.setViewportSize({ width: vp.height, height: vp.width });
  await page.waitForTimeout(150);
  const r = await page.evaluate((sel) => {
    const c = document.querySelector(sel) as HTMLCanvasElement;
    const strokes = JSON.parse(document.querySelector('[data-testid=harness]')!.getAttribute('data-strokes')!);
    const scale = Number(c.dataset.scale);
    const rect = c.getBoundingClientRect();
    const pts = strokes.flatMap((s: { points: { x: number; y: number }[] }) => s.points);
    return {
      maxX: Math.max(...pts.map((p: { x: number }) => p.x)) * scale,
      maxY: Math.max(...pts.map((p: { y: number }) => p.y)) * scale,
      w: rect.width, h: rect.height,
    };
  }, CANVAS);
  expect(r.maxX).toBeLessThanOrEqual(r.w);
  expect(r.maxY).toBeLessThanOrEqual(r.h);
});

test('drawing a stroke does not repaint every earlier stroke on each move', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __strokeCalls: number };
    w.__strokeCalls = 0;
    const orig = CanvasRenderingContext2D.prototype.stroke;
    CanvasRenderingContext2D.prototype.stroke = function (this: CanvasRenderingContext2D, ...a: [Path2D?]) {
      w.__strokeCalls++;
      return orig.apply(this, a as [Path2D]);
    };
  });
  await page.goto('/?harness=canvas');
  await page.waitForSelector(CANVAS);
  for (let i = 0; i < 20; i++) await penStroke(page, CANVAS, 50, 50 + i * 10, 300, 60 + i * 10);
  await page.evaluate(() => ((window as unknown as { __strokeCalls: number }).__strokeCalls = 0));
  await pointer(page, CANVAS, 'pointerdown', 100, 500, 'pen');
  for (let i = 1; i <= 5; i++) await pointer(page, CANVAS, 'pointermove', 100 + i * 20, 500, 'pen');
  await page.waitForTimeout(100);
  const calls = await page.evaluate(() => (window as unknown as { __strokeCalls: number }).__strokeCalls);
  await pointer(page, CANVAS, 'pointerup', 200, 500, 'pen');
  expect(calls).toBeLessThan(60);
});

const VIEW = '[data-testid=reference-view]';
type Cam = { azimuthDeg: number; elevationDeg: number; distance: number };
const refCamera = (page: import('@playwright/test').Page) => page.evaluate(() => (window as unknown as { __refCamera: Cam }).__refCamera);
const renders = (page: import('@playwright/test').Page) => page.evaluate(() => (window as unknown as { __sessionRenders: number }).__sessionRenders);

async function rotateReference(page: import('@playwright/test').Page) {
  const box = (await page.locator(VIEW).boundingBox())!;
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await pointer(page, `${VIEW} canvas`, 'pointerdown', cx, cy, 'touch');
  for (let i = 1; i <= 8; i++) await pointer(page, `${VIEW} canvas`, 'pointermove', cx + i * 12, cy + i * 4, 'touch');
  await pointer(page, `${VIEW} canvas`, 'pointerup', cx + 96, cy + 32, 'touch');
  await page.waitForTimeout(1200); // let orbit damping settle
}

test('rotating the reference does not re-render the session screen', async ({ page }) => {
  await page.goto('/?harness=session&lesson=u2-l1&fresh=1');
  await page.getByRole('button', { name: 'Start drill' }).click();
  await page.waitForSelector(`${VIEW} canvas`);
  await page.waitForTimeout(500);
  const before = await renders(page);
  const cam = await refCamera(page);
  await rotateReference(page);
  expect((await refCamera(page)).azimuthDeg).not.toBeCloseTo(cam.azimuthDeg, 0);
  expect(await renders(page)).toBe(before);
});

test('the rotated reference angle survives a reload', async ({ page }) => {
  await page.goto('/?harness=session&lesson=u2-l1&fresh=1');
  await page.getByRole('button', { name: 'Start drill' }).click();
  await page.waitForSelector(`${VIEW} canvas`);
  await page.waitForTimeout(500);
  await rotateReference(page);
  const rotated = await refCamera(page);
  await penStroke(page, CANVAS, 120, 300, 320, 420); // saves the draft straight away
  await page.waitForTimeout(300);
  await page.goto('/?harness=session&lesson=u2-l1');
  await page.waitForSelector(`${VIEW} canvas`);
  await page.waitForTimeout(500);
  const back = await refCamera(page);
  expect(back.azimuthDeg).toBeCloseTo(rotated.azimuthDeg, 0);
  expect(back.elevationDeg).toBeCloseTo(rotated.elevationDeg, 0);
});
