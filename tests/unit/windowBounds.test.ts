import { describe, it, expect } from 'vitest';
import { clampRect } from '../../src/reference/windowBounds';

const VP = { width: 834, height: 1194 };

describe('clampRect', () => {
  it('keeps a window that fits unchanged', () => {
    expect(clampRect({ x: 100, y: 100, w: 240, h: 240 }, VP)).toEqual({ x: 100, y: 100, w: 240, h: 240 });
  });
  it('pulls a window back inside the right and bottom edges', () => {
    const r = clampRect({ x: 800, y: 1180, w: 240, h: 240 }, VP);
    expect(r.x + r.w).toBeLessThanOrEqual(VP.width);
    expect(r.y + r.h).toBeLessThanOrEqual(VP.height);
  });
  it('pulls a window back inside the left and top edges', () => {
    const r = clampRect({ x: -50, y: -20, w: 240, h: 240 }, VP);
    expect(r.x).toBe(0);
    expect(r.y).toBe(0);
  });
  it('enforces the 160 minimum size', () => {
    const r = clampRect({ x: 0, y: 0, w: 50, h: 20 }, VP);
    expect(r.w).toBe(160);
    expect(r.h).toBe(160);
  });
  it('caps the size at 70% of the shorter viewport side', () => {
    const r = clampRect({ x: 0, y: 0, w: 900, h: 900 }, VP);
    expect(r.w).toBeCloseTo(834 * 0.7);
    expect(r.h).toBeCloseTo(834 * 0.7);
  });
});
