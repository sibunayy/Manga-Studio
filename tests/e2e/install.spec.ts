import { test, expect } from '@playwright/test';

const HINT = 'Add to Home Screen so Safari does not clear your drawings.';

test('install hint shows when not standalone and hides after dismiss', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(HINT)).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.getByText(HINT)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Continue: / })).toBeVisible();
  await expect(page.getByText(HINT)).toHaveCount(0);
});

test('install hint never shows in standalone mode', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^Continue: / })).toBeVisible();
  await expect(page.getByText(HINT)).toHaveCount(0);
});
