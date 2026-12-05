import { describe, expect, it } from 'vitest';
import { gridStep, onPage, pageEdge } from '../../src/canvas/workspace';

describe('workspace', () => {
  it('keeps the dot spacing between 16 and 32 screen px at any zoom, in doubling steps', () => {
    for (const z of [0.3, 0.5, 1, 1.7, 3, 6]) {
      const s = gridStep(z);
      expect(s).toBeGreaterThanOrEqual(16);
      expect(s).toBeLessThan(32);
      expect(Math.log2((28 * z) / s) % 1).toBeCloseTo(0, 6);
    }
  });

  it('keeps the page edge the same width on screen at any zoom', () => {
    const at = (z: number) => parseFloat(pageEdge(z).boxShadow.match(/0 0 0 ([\d.]+)px/)![1]) * z;
    expect(at(0.3)).toBeCloseTo(1.5, 6);
    expect(at(6)).toBeCloseTo(1.5, 6);
    expect(parseFloat(pageEdge(2).borderRadius) * 2).toBeCloseTo(12, 6);
  });

  it('knows whether a point is on the page', () => {
    expect(onPage(0, 0, 800, 600)).toBe(true);
    expect(onPage(800, 600, 800, 600)).toBe(true);
    expect(onPage(-1, 10, 800, 600)).toBe(false);
    expect(onPage(10, 601, 800, 600)).toBe(false);
  });
});
