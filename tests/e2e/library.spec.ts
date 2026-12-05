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

test('tapping Close right after Again still saves the attempt and updates Today', async ({ page }) => {
  await page.getByRole('button', { name: /^(Continue|Try again): / }).click();
  await page.getByRole('button', { name: 'Start drill' }).click();
  await penStroke(page, CANVAS, 150, 300, 350, 420);
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  // Both taps in the same moment: the picture is still being rendered when Close lands.
  await page.evaluate(() => {
    const press = (label: string) => [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === label || b.getAttribute('aria-label') === label)!.click();
    press('Again');
    press('Close session');
  });
  await expect(page.getByTestId('session')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Try again: / })).toBeVisible();
  await page.getByRole('button', { name: 'Library' }).click();
  await expect(page.getByText('1 session', { exact: true })).toBeVisible();
});

test('a backup exported here restores into a fresh browser, and importing twice adds nothing', async ({ page, browser }, info) => {
  await session(page);
  await page.getByRole('button', { name: 'Library' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export backup' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^manga-studio-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const file = info.outputPath('backup.json');
  await download.saveAs(file);
  await expect(page.getByRole('status')).toHaveText('Saved 1 drawing to a backup file.');

  const fresh = await browser.newContext({ ...info.project.use, baseURL: info.project.use.baseURL ?? 'http://localhost:4173' });
  const other = await fresh.newPage();
  await other.goto('/');
  await other.getByRole('button', { name: 'Library' }).click();
  await expect(other.getByText('Your drawings will appear here after your first session.')).toBeVisible();
  await expect(other.getByRole('button', { name: 'Export backup' })).toBeDisabled();
  await other.getByTestId('backup-file').setInputFiles(file);
  await expect(other.getByRole('status')).toHaveText('Restored 1 drawing.');
  await expect(other.getByText('1 session', { exact: true })).toBeVisible();
  await expect(other.getByRole('status')).toHaveText('Restored 1 drawing.');
  await other.getByTestId('backup-file').setInputFiles(file);
  await expect(other.getByRole('status')).toHaveText('Restored 0 drawings. 1 already here.');
  await fresh.close();
});

test('a file that is not a backup is refused with a clear message', async ({ page }) => {
  await page.getByRole('button', { name: 'Library' }).click();
  await page.getByTestId('backup-file').evaluate((el) => {
    const dt = new DataTransfer();
    dt.items.add(new File(['{"hello":1}'], 'notes.json', { type: 'application/json' }));
    (el as HTMLInputElement).files = dt.files;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.getByRole('status')).toHaveText("That file isn't a Manga Studio backup.");
});
