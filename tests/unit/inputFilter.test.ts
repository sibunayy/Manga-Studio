import { describe, it, expect } from 'vitest';
import { shouldDraw } from '../../src/canvas/inputFilter';

describe('shouldDraw', () => {
  it('is true for pen', () => expect(shouldDraw({ pointerType: 'pen' }, false)).toBe(true));
  it('is false for touch', () => expect(shouldDraw({ pointerType: 'touch' }, true)).toBe(false));
  it('allows mouse only when devMouse', () => {
    expect(shouldDraw({ pointerType: 'mouse' }, false)).toBe(false);
    expect(shouldDraw({ pointerType: 'mouse' }, true)).toBe(true);
  });
});
