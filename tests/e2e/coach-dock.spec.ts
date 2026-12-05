import { test, expect, type Page } from '@playwright/test';

async function open(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /^(Continue|Try again): / }).click();
  await page.waitForSelector('[data-testid=coach-panel]');
}

async function dragGrip(page: Page, toX: number, toY: number) {
  const g = (await page.getByRole('button', { name: 'Move panel' }).boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(toX, toY, { steps: 10 });
  await page.mouse.up();
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name.includes('portrait'), 'the side panel only exists in landscape');
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('fresh')) {
      sessionStorage.setItem('fresh', '1');
      localStorage.removeItem('manga.coach');
    }
  });
});

test('coach panel starts docked left at 240px and the page is beside it', async ({ page }) => {
  await open(page);
  const panel = page.getByTestId('coach-panel');
  await expect(panel).toHaveAttribute('data-dock', 'left');
  expect(Math.round((await panel.boundingBox())!.width)).toBe(240);
});

test('dragging the grip floats the panel over the page, and the page grows', async ({ page }) => {
  await open(page);
  const canvas = page.locator('[data-testid=drawing-canvas]');
  await page.getByRole('button', { name: 'Start drill' }).click().catch(() => {});
  const before = (await canvas.boundingBox())!.width;
  await dragGrip(page, 600, 300);
  const panel = page.getByTestId('coach-panel');
  await expect(panel).toHaveAttribute('data-dock', 'float');
  const after = (await canvas.boundingBox())!.width;
  expect(after).toBeGreaterThan(before + 200);
  const b = (await panel.boundingBox())!;
  expect(b.x).toBeGreaterThan(300);
  await expect(panel).toHaveCSS('background-color', /0\.6\)$/);
});

test('letting go near the right edge docks the panel on the right', async ({ page }) => {
  await open(page);
  const vp = page.viewportSize()!;
  await dragGrip(page, vp.width - 30, 300);
  const panel = page.getByTestId('coach-panel');
  await expect(panel).toHaveAttribute('data-dock', 'right');
  expect((await panel.boundingBox())!.x).toBeGreaterThan(vp.width - 270);
  await expect(page.getByTestId('dock-hint')).toHaveCount(0);
});

test('arrow keys on the grip dock the panel, and the choice is remembered', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Move panel' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('coach-panel')).toHaveAttribute('data-dock', 'right');
  await page.reload();
  await page.getByRole('button', { name: /^(Continue|Try again): / }).click();
  await expect(page.getByTestId('coach-panel')).toHaveAttribute('data-dock', 'right');
});

async function dragHandle(page: Page, dx: number, dy: number) {
  const g = (await page.getByRole('button', { name: 'Resize panel' }).boundingBox())!;
  const x = g.x + g.width / 2;
  const y = g.y + g.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 8 });
  await page.mouse.up();
}

test('dragging the bottom-right corner resizes a floating panel in both directions', async ({ page }) => {
  await open(page);
  await dragGrip(page, 600, 200);
  const panel = page.getByTestId('coach-panel');
  const a = (await panel.boundingBox())!;
  await dragHandle(page, 120, 90);
  const b = (await panel.boundingBox())!;
  expect(Math.round(b.width - a.width)).toBe(120);
  expect(Math.round(b.height - a.height)).toBe(90);
  expect(Math.round(b.x)).toBe(Math.round(a.x));
});

test('the corner cannot shrink the panel below its minimum', async ({ page }) => {
  await open(page);
  await dragGrip(page, 600, 200);
  await dragHandle(page, -400, -400);
  const b = (await page.getByTestId('coach-panel').boundingBox())!;
  expect(Math.round(b.width)).toBe(200);
  expect(Math.round(b.height)).toBe(160);
});

test('a docked panel resizes its width and the page gives way', async ({ page }) => {
  await open(page);
  const canvas = page.locator('[data-testid=drawing-canvas]');
  const before = (await canvas.boundingBox())!.width;
  await dragHandle(page, 100, 0);
  const panel = page.getByTestId('coach-panel');
  await expect(panel).toHaveAttribute('data-dock', 'left');
  expect(Math.round((await panel.boundingBox())!.width)).toBe(340);
  expect(Math.round(before - (await canvas.boundingBox())!.width)).toBe(100);
});

test('arrow keys on the corner resize, and the size is remembered', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Resize panel' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  expect(Math.round((await page.getByTestId('coach-panel').boundingBox())!.width)).toBe(280);
  await page.reload();
  await page.getByRole('button', { name: /^(Continue|Try again): / }).click();
  expect(Math.round((await page.getByTestId('coach-panel').boundingBox())!.width)).toBe(280);
});

test('lesson figures and sources live inside the panel, with no external link', async ({ page }) => {
  await page.goto('/?harness=session&fresh=1&lesson=u2-l1');
  const panel = page.getByTestId('coach-panel');
  await expect(panel.getByRole('tab', { name: 'Sources' })).toBeVisible();
  await expect(panel.locator('a[href^="http"]')).toHaveCount(0);
  await panel.getByRole('tab', { name: 'Example' }).click();
  await panel.getByRole('button', { name: /Enlarge figure/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).last().click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
