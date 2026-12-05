import { test, expect, type Page } from '@playwright/test';
import { penStroke } from './helpers';

const VP = '[data-testid=canvas-viewport]';

async function toDrill(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /^(Continue|Try again): / }).click();
  await page.getByRole('button', { name: 'Start drill' }).click();
  await page.waitForSelector(VP);
}

type Ev = { type: string; id: number; x: number; y: number };
const fire = (page: Page, evs: Ev[]) =>
  page.evaluate((evs) => {
    const el = document.querySelector('[data-testid=canvas-viewport]')!;
    for (const e of evs) el.dispatchEvent(new PointerEvent(e.type, { pointerId: e.id, pointerType: 'touch', clientX: e.x, clientY: e.y, bubbles: true, isPrimary: e.id === 1 }));
  }, evs);

const tap = (page: Page, n: number) => {
  const ids = Array.from({ length: n }, (_, i) => i + 1);
  return fire(page, [...ids.map((id) => ({ type: 'pointerdown', id, x: 500 + id * 40, y: 400 })), ...ids.map((id) => ({ type: 'pointerup', id, x: 500 + id * 40, y: 400 }))]);
};

const count = (page: Page) => page.getByTestId('session').getAttribute('data-stroke-count');

test('two-finger tap undoes, three-finger tap redoes', async ({ page }) => {
  await toDrill(page);
  await penStroke(page, '[data-testid=drawing-canvas]', 400, 300, 700, 300);
  await expect.poll(() => count(page)).toBe('1');
  await page.waitForTimeout(450); // taps right after the Pencil lifts are treated as a resting hand
  await tap(page, 2);
  await expect.poll(() => count(page)).toBe('0');
  await tap(page, 3);
  await expect.poll(() => count(page)).toBe('1');
});

test('two-finger drag pans and twists the page; reset view restores it', async ({ page }) => {
  await toDrill(page);
  await fire(page, [
    { type: 'pointerdown', id: 1, x: 500, y: 400 },
    { type: 'pointerdown', id: 2, x: 600, y: 400 },
    { type: 'pointermove', id: 1, x: 560, y: 420 },
    { type: 'pointermove', id: 2, x: 650, y: 470 },
    { type: 'pointerup', id: 1, x: 560, y: 420 },
    { type: 'pointerup', id: 2, x: 650, y: 470 },
  ]);
  const view = async () => (await page.locator(VP).getAttribute('data-view'))!.split(',').map(Number);
  await expect.poll(async () => (await view())[2]).toBeGreaterThan(0.3);
  const v = await view();
  expect(Math.abs(v[0]) + Math.abs(v[1])).toBeGreaterThan(5);
  await expect.poll(() => count(page)).toBe('0'); // a gesture is not an undo
  await page.getByRole('button', { name: 'Reset view' }).click();
  await expect(page.locator(VP)).toHaveAttribute('data-view', '0.0,0.0,0.000,1.000');
});

test('a two-finger tap right after a pen stroke is a resting hand, not an undo', async ({ page }) => {
  await toDrill(page);
  await penStroke(page, '[data-testid=drawing-canvas]', 400, 300, 700, 300);
  await tap(page, 2);
  await page.waitForTimeout(300);
  await expect.poll(() => count(page)).toBe('1');
});

test('the Pencil still draws where the finger sees it after the page is zoomed', async ({ page }) => {
  await toDrill(page);
  await fire(page, [
    { type: 'pointerdown', id: 1, x: 400, y: 400 },
    { type: 'pointerdown', id: 2, x: 500, y: 400 },
    { type: 'pointermove', id: 1, x: 350, y: 400 },
    { type: 'pointermove', id: 2, x: 550, y: 400 },
    { type: 'pointerup', id: 1, x: 350, y: 400 },
    { type: 'pointerup', id: 2, x: 550, y: 400 },
  ]);
  const zoom = async () => Number((await page.locator(VP).getAttribute('data-view'))!.split(',')[3]);
  await expect.poll(zoom).toBeCloseTo(2, 1);
  await page.waitForTimeout(450);
  await penStroke(page, '[data-testid=drawing-canvas]', 420, 300, 520, 300);
  await expect.poll(() => count(page)).toBe('1');
});
