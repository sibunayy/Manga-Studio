import { test, expect } from '@playwright/test';

test('loads with manuscript background', async ({ page }) => {
  await page.goto('/');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(244, 246, 249)');
});

test('manifest is linked and standalone', async ({ page }) => {
  await page.goto('/');
  const href = await page.getAttribute('link[rel=manifest]', 'href');
  expect(href).toBeTruthy();
  const res = await page.request.get(href!);
  const json = await res.json();
  expect(json.display).toBe('standalone');
});

test('service worker registers', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  const controlled = await page.evaluate(() => navigator.serviceWorker.controller !== null);
  expect(controlled).toBe(true);
});
