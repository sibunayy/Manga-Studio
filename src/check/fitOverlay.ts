import type { Stroke } from '../canvas/strokes';
import type { Polyline } from '../reference/construction';

export type { Polyline };

interface Box { minX: number; minY: number; maxX: number; maxY: number }

function bounds(points: [number, number][]): Box | null {
  if (!points.length) return null;
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const [x, y] of points) {
    b.minX = Math.min(b.minX, x); b.maxX = Math.max(b.maxX, x);
    b.minY = Math.min(b.minY, y); b.maxY = Math.max(b.maxY, y);
  }
  return b;
}

/** Uniformly scale and move the overlay so its bounding box matches the drawing's (centre and larger side). */
export function fitOverlay(lines: Polyline[], strokes: Stroke[], page = { w: 1, h: 1 }): Polyline[] {
  const src = bounds(lines.flat());
  if (!src) return [];
  const drawn = bounds(strokes.filter((s) => s.tool === 'pencil').flatMap((s) => s.points.map((p) => [p.x, p.y] as [number, number])));
  const target = drawn ?? (() => {
    const half = Math.min(page.w, page.h) * 0.3;
    return { minX: page.w / 2 - half, maxX: page.w / 2 + half, minY: page.h / 2 - half, maxY: page.h / 2 + half };
  })();
  const srcSide = Math.max(src.maxX - src.minX, src.maxY - src.minY) || 1;
  const dstSide = Math.max(target.maxX - target.minX, target.maxY - target.minY) || 0.3;
  const k = dstSide / srcSide;
  const sc = [(src.minX + src.maxX) / 2, (src.minY + src.maxY) / 2];
  const dc = [(target.minX + target.maxX) / 2, (target.minY + target.maxY) / 2];
  return lines.map((l) => l.map(([x, y]) => [dc[0] + (x - sc[0]) * k, dc[1] + (y - sc[1]) * k] as [number, number]));
}
