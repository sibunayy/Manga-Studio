import { test, expect, type Page } from '@playwright/test';
import { penStroke } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';

async function runToVerdict(page: Page, verdict: 'Got it' | 'Again') {
  await page.getByRole('button', { name: 'Start drill' }).click();
  await penStroke(page, CANVAS, 150, 300, 350, 420);
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: verdict }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('first run shows "Continue: Ghosted lines"', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Continue: Ghosted lines' })).toBeVisible();
});

test('after got-it on u1-l1 shows the next lesson', async ({ page }) => {
  await page.getByRole('button', { name: 'Continue: Ghosted lines' }).click();
  await runToVerdict(page, 'Got it');
  await penStroke(page, CANVAS, 150, 300, 350, 420);
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('button', { name: 'Continue: Ghosted curves' })).toBeVisible();
});

test('after again shows "Try again"', async ({ page }) => {
  await page.getByRole('button', { name: 'Continue: Ghosted lines' }).click();
  await runToVerdict(page, 'Again');
  // The verdict saves asynchronously; wait for the fresh drill so Today reads the saved attempt.
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
  await page.getByRole('button', { name: 'Close session' }).click();
  await expect(page.getByRole('button', { name: 'Try again: Ghosted lines' })).toBeVisible();
});

test('map tap starts that lesson', async ({ page }) => {
  await page.getByRole('button', { name: 'Path' }).click();
  await page.getByRole('button', { name: /^Boxes/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Boxes');
  await page.getByRole('button', { name: 'Start Boxes' }).click();
  await expect(page.getByTestId('coach-panel')).toContainText('Boxes');
  await expect(page.getByTestId('session')).toBeVisible();
});

test('rail moves between Today, Path and Library and hides in a session', async ({ page }) => {
  const rail = page.getByRole('navigation', { name: 'Studio' });
  await rail.getByRole('button', { name: 'Library' }).click();
  await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible();
  await rail.getByRole('button', { name: 'Today' }).click();
  await page.getByRole('button', { name: /^Continue:/ }).click();
  await expect(rail).toHaveCount(0);
});

test('Escape closes the lesson preview and returns focus to the lesson', async ({ page }) => {
  await page.getByRole('button', { name: 'Path' }).click();
  const boxes = page.getByRole('button', { name: /^Boxes/ });
  await boxes.click();
  await expect(page.getByRole('button', { name: 'Start Boxes' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(boxes).toBeFocused();
});
