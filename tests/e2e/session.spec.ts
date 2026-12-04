import { test, expect, type Page } from '@playwright/test';
import { penStroke } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';

async function countAttempts(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const req = indexedDB.open('manga-studio-attempts');
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('attempts')) return resolve(0);
          const c = db.transaction('attempts').objectStore('attempts').count();
          c.onsuccess = () => resolve(c.result);
        };
      }),
  );
}

const seed = (page: Page) => page.getAttribute('[data-testid=reference-window]', 'data-seed');

async function toSelfCheck(page: Page) {
  await page.getByRole('button', { name: 'Start drill' }).click();
  await penStroke(page, CANVAS, 120, 300, 320, 420);
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?harness=session&lesson=u2-l1&fresh=1');
  await page.waitForSelector(CANVAS);
});

test('full session saves a drill and a payoff attempt', async ({ page }) => {
  await toSelfCheck(page);
  await page.getByRole('button', { name: 'Got it' }).click();
  await penStroke(page, CANVAS, 150, 300, 300, 450);
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByTestId('session-done')).toBeVisible();
  expect(await countAttempts(page)).toBe(2);
});

test('again produces a different reference seed', async ({ page }) => {
  await page.getByRole('button', { name: 'Start drill' }).click();
  const before = await seed(page);
  await penStroke(page, CANVAS, 120, 300, 320, 420);
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Again' }).click();
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
  expect(await seed(page)).not.toBe(before);
  expect(await countAttempts(page)).toBe(1);
});

test('reload mid-drill resumes at drill with strokes', async ({ page }) => {
  await page.getByRole('button', { name: 'Start drill' }).click();
  await penStroke(page, CANVAS, 120, 300, 320, 420);
  await page.waitForTimeout(5600);
  await page.goto('/?harness=session&lesson=u2-l1');
  await page.waitForSelector(CANVAS);
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
  const n = await page.getAttribute('[data-testid=session]', 'data-stroke-count');
  expect(n).toBe('1');
});

test('save failure shows the message and keeps strokes', async ({ page }) => {
  await toSelfCheck(page);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.getByText("Couldn't save. Your drawing is still here.")).toBeVisible();
  expect(await page.getAttribute('[data-testid=session]', 'data-stroke-count')).toBe('1');
  expect(await page.getAttribute('[data-testid=session]', 'data-step')).toBe('selfcheck');
});

test('coach panel is a left column in landscape and a top strip in portrait', async ({ page }) => {
  const vp = page.viewportSize()!;
  const b = (await page.getByTestId('coach-panel').boundingBox())!;
  if (vp.width > vp.height) {
    expect(b.x).toBeLessThan(12);
    expect(Math.round(b.width)).toBe(280);
    expect(b.height).toBeGreaterThan(vp.height * 0.9);
  } else {
    expect(b.y).toBeLessThan(12);
    expect(b.width).toBeGreaterThan(vp.width * 0.9);
    expect(Math.round(b.height)).toBe(64);
  }
});

test('all buttons are at least 44px', async ({ page }) => {
  const sizes = await page.$$eval('button, [role=button]', (els) =>
    els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => Math.min(r.width, r.height)),
  );
  expect(sizes.length).toBeGreaterThan(0);
  for (const s of sizes) expect(s).toBeGreaterThanOrEqual(44);
});
