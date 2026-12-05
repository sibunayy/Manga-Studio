import { test, expect } from '@playwright/test';

const failIdb = () => {
  IDBFactory.prototype.open = () => {
    throw new DOMException('blocked', 'SecurityError');
  };
};

test('a storage failure shows an error, not an empty library', async ({ page }) => {
  await page.addInitScript(failIdb);
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText("Couldn't load your progress");
  await page.getByRole('button', { name: 'Library' }).click();
  await expect(page.getByRole('alert')).toContainText("Couldn't load your drawings");
  await expect(page.getByText('Your drawings will appear here after your first session.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Path' }).click();
  await expect(page.getByRole('alert')).toContainText("Couldn't load your progress");
});

test('lesson text is selectable, the canvas and controls are not', async ({ page }) => {
  await page.goto('/?harness=session&lesson=u2-l1&fresh=1');
  const sel = (selector: string) =>
    page.locator(selector).first().evaluate((el) => {
      const cs = getComputedStyle(el);
      return cs.userSelect || cs.webkitUserSelect;
    });
  expect(await sel('body')).not.toBe('none');
  expect(await sel('[data-testid=drawing-canvas]')).toBe('none');
  expect(await sel('button')).toBe('none');
});

test('no backdrop blur on controls over the canvas', async ({ page }) => {
  await page.goto('/?harness=session&lesson=u2-l1&fresh=1');
  const blurred = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid=session] *')].filter((el) => {
      const cs = getComputedStyle(el) as CSSStyleDeclaration & { webkitBackdropFilter?: string };
      const f = cs.backdropFilter || cs.webkitBackdropFilter || 'none';
      return f !== 'none';
    }).length,
  );
  expect(blurred).toBe(0);
});
