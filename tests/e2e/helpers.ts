import type { Page } from '@playwright/test';

export type PType = 'pen' | 'touch' | 'mouse';

/** Dispatch a synthetic pointer event at client coords on the element matching selector. */
export async function pointer(
  page: Page,
  selector: string,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  x: number,
  y: number,
  pointerType: PType,
  pointerId = pointerType === 'pen' ? 2 : 10,
) {
  await page.evaluate(
    ({ selector, type, x, y, pointerType, pointerId }) => {
      const el = document.querySelector(selector)!;
      el.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true, cancelable: true, clientX: x, clientY: y,
          pointerType, pointerId, isPrimary: true, pressure: type === 'pointerup' ? 0 : 0.5,
        }),
      );
    },
    { selector, type, x, y, pointerType, pointerId },
  );
}

/** Draw a straight pen stroke from (x1,y1) to (x2,y2) in client coords. */
export async function penStroke(page: Page, selector: string, x1: number, y1: number, x2: number, y2: number) {
  await pointer(page, selector, 'pointerdown', x1, y1, 'pen');
  for (let i = 1; i <= 5; i++) {
    await pointer(page, selector, 'pointermove', x1 + ((x2 - x1) * i) / 5, y1 + ((y2 - y1) * i) / 5, 'pen');
  }
  await pointer(page, selector, 'pointerup', x2, y2, 'pen');
}

/** Draw a diagonal pen stroke well inside the page, wherever the page is on screen. */
export async function penAcrossPage(page: Page, selector = '[data-testid=drawing-canvas]') {
  const b = (await page.locator(selector).boundingBox())!;
  await penStroke(page, selector, b.x + b.width * 0.3, b.y + b.height * 0.3, b.x + b.width * 0.6, b.y + b.height * 0.5);
}
