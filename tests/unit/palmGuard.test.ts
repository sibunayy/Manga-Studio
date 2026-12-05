import { describe, it, expect } from 'vitest';
import { PalmGuard, PEN_GRACE_MS } from '../../src/reference/palmGuard';

describe('PalmGuard', () => {
  it('lets a finger rotate the reference when the pen is away', () => {
    const g = new PalmGuard();
    expect(g.allowTouch('pointerdown', 10, 0)).toBe(true);
    expect(g.allowTouch('pointermove', 10, 16)).toBe(true);
    expect(g.allowTouch('pointerup', 10, 32)).toBe(true);
  });

  it('ignores a palm that lands while the pen is drawing, for its whole contact', () => {
    const g = new PalmGuard();
    g.pen('pointerdown', 0);
    expect(g.allowTouch('pointerdown', 10, 5)).toBe(false);
    g.pen('pointerup', 50);
    expect(g.allowTouch('pointermove', 10, 2000)).toBe(false);
    expect(g.allowTouch('pointerup', 10, 2010)).toBe(false);
  });

  it('ignores a palm that lands just after the pen lifts', () => {
    const g = new PalmGuard();
    g.pen('pointerdown', 0);
    g.pen('pointerup', 100);
    expect(g.allowTouch('pointerdown', 10, 100 + PEN_GRACE_MS - 1)).toBe(false);
    expect(g.allowTouch('pointerdown', 11, 100 + PEN_GRACE_MS + 1)).toBe(true);
  });

  it('freezes a touch that was rotating once the pen goes down', () => {
    const g = new PalmGuard();
    expect(g.allowTouch('pointerdown', 10, 0)).toBe(true);
    g.pen('pointerdown', 10);
    expect(g.allowTouch('pointermove', 10, 20)).toBe(false);
    expect(g.allowTouch('pointerup', 10, 30)).toBe(true);
  });

  it('a cancelled pen counts as lifted', () => {
    const g = new PalmGuard();
    g.pen('pointerdown', 0);
    g.pen('pointercancel', 10);
    expect(g.allowTouch('pointerdown', 10, 10 + PEN_GRACE_MS)).toBe(true);
  });
});
