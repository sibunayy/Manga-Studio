import { test, expect, type Page } from '@playwright/test';
import { penStroke } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';

async function againCycle(page: Page) {
  await penStroke(page, CANVAS, 120, 300, 320, 420);
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Again' }).click();
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?harness=session&lesson=u2-l1&fresh=1');
  await page.waitForSelector(CANVAS);
  await page.getByRole('button', { name: 'Start drill' }).click();
});

test('tab hidden with no past tries', async ({ page }) => {
  await expect(page.getByRole('button', { name: /Past tries/ })).toHaveCount(0);
});

test('shows count and thumbnails newest first', async ({ page }) => {
  await againCycle(page);
  await againCycle(page);
  await page.getByRole('button', { name: 'Past tries (2)' }).click();
  const times = await page.$$eval('[data-testid=attempt-thumb]', (els) => els.map((e) => Number(e.getAttribute('data-finished'))));
  expect(times.length).toBe(2);
  expect(times[0]).toBeGreaterThan(times[1]);
});

test('tapping a thumbnail toggles the ghost layer', async ({ page }) => {
  await againCycle(page);
  await page.getByRole('button', { name: 'Past tries (1)' }).click();
  const session = page.getByTestId('session');
  await expect(session).toHaveAttribute('data-ghost', 'off');
  await page.getByTestId('attempt-thumb').first().click();
  await expect(session).toHaveAttribute('data-ghost', 'on');
  await page.getByTestId('attempt-thumb').first().click();
  await expect(session).toHaveAttribute('data-ghost', 'off');
});
