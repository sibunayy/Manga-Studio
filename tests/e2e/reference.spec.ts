import { test, expect } from '@playwright/test';
import { pointer } from './helpers';

const WIN = '[data-testid=reference-window]';
const VIEW = '[data-testid=reference-view]';
const frames = (page: import('@playwright/test').Page) => page.evaluate(() => (window as unknown as { __refFrames: number }).__refFrames ?? 0);

test.beforeEach(async ({ page }) => {
  await page.goto('/?harness=reference');
  await page.waitForSelector(`${VIEW} canvas`);
  await page.waitForTimeout(500);
});

test('idle window renders no frames for 2s', async ({ page }) => {
  const a = await frames(page);
  await page.waitForTimeout(2000);
  expect(await frames(page)).toBe(a);
});

test('dragging inside the window increases frames', async ({ page }) => {
  const box = (await page.locator(VIEW).boundingBox())!;
  const a = await frames(page);
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await pointer(page, `${VIEW} canvas`, 'pointerdown', cx, cy, 'touch');
  for (let i = 1; i <= 5; i++) await pointer(page, `${VIEW} canvas`, 'pointermove', cx + i * 15, cy, 'touch');
  await pointer(page, `${VIEW} canvas`, 'pointerup', cx + 75, cy, 'touch');
  await page.waitForTimeout(300);
  expect(await frames(page)).toBeGreaterThan(a);
});

test('window stays visible after orientation change', async ({ page }) => {
  const vp = page.viewportSize()!;
  await page.setViewportSize({ width: vp.height, height: vp.width });
  await page.waitForTimeout(200);
  const b = (await page.locator(WIN).boundingBox())!;
  const nvp = page.viewportSize()!;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.y).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(nvp.width + 1);
  expect(b.y + b.height).toBeLessThanOrEqual(nvp.height + 1);
});

test('dragging the title bar moves the window', async ({ page }) => {
  const bar = `${WIN} [data-testid=reference-bar]`;
  const b = (await page.locator(bar).boundingBox())!;
  const before = (await page.locator(WIN).boundingBox())!;
  const x = b.x + 20, y = b.y + b.height / 2;
  await pointer(page, bar, 'pointerdown', x, y, 'touch');
  await pointer(page, bar, 'pointermove', x - 100, y + 80, 'touch');
  await pointer(page, bar, 'pointerup', x - 100, y + 80, 'touch');
  const after = (await page.locator(WIN).boundingBox())!;
  expect(Math.round(after.x)).toBe(Math.round(before.x - 100));
  expect(Math.round(after.y)).toBe(Math.round(before.y + 80));
});

async function touchDrag(page: import('@playwright/test').Page, id = 10) {
  const box = (await page.locator(VIEW).boundingBox())!;
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await pointer(page, `${VIEW} canvas`, 'pointerdown', cx, cy, 'touch', id);
  for (let i = 1; i <= 5; i++) await pointer(page, `${VIEW} canvas`, 'pointermove', cx + i * 15, cy, 'touch', id);
  await pointer(page, `${VIEW} canvas`, 'pointerup', cx + 75, cy, 'touch', id);
  await page.waitForTimeout(300);
}

test('a palm on the window does not rotate it while the pen is down', async ({ page }) => {
  await pointer(page, 'body', 'pointerdown', 40, 400, 'pen');
  const a = await frames(page);
  await touchDrag(page);
  expect(await frames(page)).toBe(a);
  await pointer(page, 'body', 'pointerup', 60, 420, 'pen');
  await page.waitForTimeout(600);
  const b = await frames(page);
  await touchDrag(page, 11);
  expect(await frames(page)).toBeGreaterThan(b);
});
