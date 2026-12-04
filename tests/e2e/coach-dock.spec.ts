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
  await expect(panel).toHaveCSS('background-color', /0\.85\)$/);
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
