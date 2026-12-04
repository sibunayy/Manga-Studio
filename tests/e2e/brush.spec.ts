import { test, expect } from '@playwright/test';
import { penStroke } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';

async function toDrill(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /^(Continue|Try again): / }).click();
  await page.getByRole('button', { name: 'Start drill' }).click();
  await page.waitForSelector(CANVAS);
}

const alphaAt = (page: import('@playwright/test').Page, x: number, y: number) =>
  page.evaluate(
    ({ x, y }) => {
      const c = document.querySelector('[data-testid=drawing-canvas]') as HTMLCanvasElement;
      const r = c.getBoundingClientRect();
      const dpr = c.width / r.width;
      return c.getContext('2d')!.getImageData(Math.round((x - r.left) * dpr), Math.round((y - r.top) * dpr), 1, 1).data[3];
    },
    { x, y },
  );

test('opacity slider makes new ink translucent', async ({ page }) => {
  await toDrill(page);
  const op = page.getByRole('slider', { name: 'Opacity' });
  await op.focus();
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowDown');
  await expect(op).toHaveAttribute('aria-valuenow', '50');
  await penStroke(page, CANVAS, 300, 400, 700, 400);
  const a = await alphaAt(page, 500, 400);
  expect(a).toBeGreaterThan(80);
  expect(a).toBeLessThan(200);
});

test('brush size slider widens new strokes and undo/redo step through them', async ({ page }) => {
  await toDrill(page);
  const size = page.getByRole('slider', { name: 'Brush size' });
  await size.focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowUp');
  await penStroke(page, CANVAS, 300, 500, 700, 500);
  expect(await alphaAt(page, 500, 495)).toBeGreaterThan(200);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByTestId('session')).toHaveAttribute('data-stroke-count', '0');
  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(page.getByTestId('session')).toHaveAttribute('data-stroke-count', '1');
});
