import { describe, it, expect } from 'vitest';
import { fitOverlay, type Polyline } from '../../src/check/fitOverlay';
import type { Stroke } from '../../src/canvas/strokes';

const bbox = (lines: Polyline[]) => {
  const xs = lines.flat().map((p) => p[0]), ys = lines.flat().map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
};
const stroke = (pts: [number, number][]): Stroke => ({ tool: 'pencil', points: pts.map(([x, y]) => ({ x, y, p: 0.5, t: 0 })) });
const square: Polyline[] = [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]];

describe('fitOverlay', () => {
  it("centres on the drawing's bbox centre", () => {
    const b = bbox(fitOverlay(square, [stroke([[0.2, 0.3], [0.6, 0.5]])]));
    expect((b.minX + b.maxX) / 2).toBeCloseTo(0.4);
    expect((b.minY + b.maxY) / 2).toBeCloseTo(0.4);
  });

  it("scale matches the drawing's larger side", () => {
    const b = bbox(fitOverlay(square, [stroke([[0.2, 0.3], [0.6, 0.5]])]));
    expect(b.maxX - b.minX).toBeCloseTo(0.4);
  });

  it('with no strokes returns lines centred on the page', () => {
    const b = bbox(fitOverlay(square, [], { w: 1.4, h: 1 }));
    expect((b.minX + b.maxX) / 2).toBeCloseTo(0.7);
    expect((b.minY + b.maxY) / 2).toBeCloseTo(0.5);
  });

  it('ignores eraser strokes when measuring the drawing', () => {
    const eraser: Stroke = { tool: 'eraser', points: [{ x: 5, y: 5, p: 0.5, t: 0 }] };
    const b = bbox(fitOverlay(square, [stroke([[0.2, 0.2], [0.4, 0.4]]), eraser]));
    expect(b.maxX).toBeCloseTo(0.4);
  });
});
