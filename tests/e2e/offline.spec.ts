import { test, expect } from '@playwright/test';
import { penStroke } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';

// The studio is a PWA used away from wifi: once the service worker has taken control,
// a cold reload with no network must still start a lesson, draw, and open the lazy chunks.
test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // the first load is not controlled yet
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Continue: / })).toBeVisible();

  // The session screen is a lazy chunk: it must come from the precache.
  await page.getByRole('button', { name: /^Continue: / }).click();
  await page.getByRole('button', { name: 'Start drill' }).click();
  await penStroke(page, CANVAS, 150, 300, 350, 420);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();

  // Attempts live in IndexedDB, so the library works offline too.
  await page.getByRole('button', { name: 'Close session' }).click();
  await page.getByRole('navigation', { name: 'Studio' }).getByRole('button', { name: 'Library' }).click();
  await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible();
});

test('the 3D reference window loads offline', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Path' }).click();
  await page.getByRole('button', { name: /^Boxes/ }).click();
  await page.getByRole('button', { name: 'Start Boxes' }).click();
  await expect(page.locator('[data-testid=reference-view] canvas')).toBeVisible();
});
