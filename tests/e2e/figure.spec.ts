import { test, expect } from '@playwright/test';

const WIN = '[data-testid=reference-window]';
const VIEW = '[data-testid=reference-view]';

test.beforeEach(async ({ page }) => {
  await page.goto('/?harness=reference&kind=figure');
  await page.waitForSelector(`${VIEW} canvas`);
  await page.waitForTimeout(500);
});

test('the mannequin has a proportions panel that opens and closes', async ({ page }) => {
  await expect(page.locator('[data-testid=proportion-panel]')).toHaveCount(0);
  await page.locator('[data-testid=proportions-toggle]').click();
  await expect(page.locator('[data-testid=proportion-panel]')).toBeVisible();
  await expect(page.locator('[data-testid^=proportion-]:is(input)')).toHaveCount(4);
  await page.locator('[data-testid=proportions-toggle]').click();
  await expect(page.locator('[data-testid=proportion-panel]')).toHaveCount(0);
});

test('moving a slider redraws the figure and opening the panel does not move the window', async ({ page }) => {
  const before = (await page.locator(WIN).boundingBox())!;
  const frames = () => page.evaluate(() => (window as unknown as { __refFrames?: number }).__refFrames ?? 0);
  await page.locator('[data-testid=proportions-toggle]').click();
  expect(await page.locator(WIN).boundingBox()).toEqual(before);
  const f = await frames();
  const slider = page.locator('[data-testid=proportion-heads]');
  await slider.fill('9');
  await expect(slider).toHaveValue('9');
  await page.waitForTimeout(300);
  expect(await frames()).toBeGreaterThan(f);
});

test('primitive references have no proportions button', async ({ page }) => {
  await page.goto('/?harness=reference');
  await page.waitForSelector(`${VIEW} canvas`);
  await expect(page.locator('[data-testid=proportions-toggle]')).toHaveCount(0);
});
