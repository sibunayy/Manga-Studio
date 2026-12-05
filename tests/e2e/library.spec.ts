import { test, expect, type Page } from '@playwright/test';
import { penStroke } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';

async function session(page: Page) {
  await page.getByRole('button', { name: /^(Continue|Try again): / }).click();
  await page.getByRole('button', { name: 'Start drill' }).click();
  await penStroke(page, CANVAS, 150, 300, 350, 420);
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Again' }).click();
  await page.getByRole('button', { name: 'Close session' }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('empty library shows the empty state', async ({ page }) => {
  await page.getByRole('button', { name: 'Library' }).click();
  await expect(page.getByText('Your drawings will appear here after your first session.')).toBeVisible();
});

test('after two sessions shows a before/after pair', async ({ page }) => {
  await session(page);
  await session(page);
  await page.getByRole('button', { name: 'Library' }).click();
  await expect(page.getByTestId('before-after').first().getByRole('img')).toHaveCount(2);
  await expect(page.getByText('2 sessions')).toBeVisible();
});
