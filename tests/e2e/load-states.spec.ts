import { test, expect, type Page } from '@playwright/test';

/** Make every IndexedDB open throw until the test lets storage back. */
async function breakStorage(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __idbDown: boolean };
    w.__idbDown = true;
    const open = indexedDB.open.bind(indexedDB);
    indexedDB.open = ((...args: Parameters<IDBFactory['open']>) => {
      if (w.__idbDown) throw new DOMException('storage unavailable', 'UnknownError');
      return open(...args);
    }) as IDBFactory['open'];
  });
}
const restoreStorage = (page: Page) => page.evaluate(() => { (window as unknown as { __idbDown: boolean }).__idbDown = false; });

test('Library says it could not load, not "no drawings yet", and recovers on retry', async ({ page }) => {
  await breakStorage(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Library' }).click();
  await expect(page.getByRole('alert')).toContainText("Couldn't load your drawings");
  await expect(page.getByText('Your drawings will appear here')).toHaveCount(0);
  await restoreStorage(page);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByText('Your drawings will appear here')).toBeVisible();
});

test('Today shows an error in place of the next lesson, with a way to the Path', async ({ page }) => {
  await breakStorage(page);
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText("Couldn't load your progress");
  await expect(page.getByRole('button', { name: /^Continue:/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pick a lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Path' })).toBeVisible();
});

test('Today recovers on retry', async ({ page }) => {
  await breakStorage(page);
  await page.goto('/');
  await expect(page.getByRole('alert')).toBeVisible();
  await restoreStorage(page);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('button', { name: 'Continue: Ghosted lines' })).toBeVisible();
});

test('Path keeps lessons startable but hides badges it cannot know', async ({ page }) => {
  await breakStorage(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Path' }).click();
  await expect(page.getByRole('alert')).toContainText("Couldn't load your progress");
  await expect(page.getByText('Not started')).toHaveCount(0);
  await page.getByRole('button', { name: /^Boxes/ }).click();
  await expect(page.getByRole('button', { name: 'Start Boxes' })).toBeVisible();
});
