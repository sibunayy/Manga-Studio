import { INK_COLOR } from './palette';

/** One screentone cell as a share of the page's shorter side. */
const CELL_UNITS = 0.006;
const MIN_CELL_PX = 6;
/** Dots this dense would touch (the 45 degree lattice closes at pi/4). */
export const MAX_DENSITY = 0.75;

/** Cell size in device pixels, so the tone looks the same size at any zoom of the page. */
export function cellPx(scale: number, dpr: number): number {
  return Math.max(MIN_CELL_PX, Math.round(CELL_UNITS * scale * dpr));
}

/** Dot radius in a cell of the given size that covers `density` of the area. Two dots per cell, on a 45 degree lattice. */
export function dotRadius(cell: number, density: number): number {
  const d = Math.min(MAX_DENSITY, Math.max(0, density));
  return cell * Math.sqrt(d / (2 * Math.PI));
}

const cache = new Map<string, CanvasPattern>();

/** A repeating screentone fill. Anchored to the canvas origin, so overlapping strokes of one tone line up. */
export function tonePattern(ctx: CanvasRenderingContext2D, density: number, cell: number, color = INK_COLOR): CanvasPattern {
  const key = `${density}|${cell}|${color}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const tile = document.createElement('canvas');
  tile.width = tile.height = cell;
  const t = tile.getContext('2d')!;
  t.fillStyle = color;
  const r = dotRadius(cell, density);
  // Dots at the corners too, so the tile wraps without a seam.
  for (const [x, y] of [[0, 0], [cell, 0], [0, cell], [cell, cell], [cell / 2, cell / 2]]) {
    t.beginPath();
    t.arc(x, y, r, 0, Math.PI * 2);
    t.fill();
  }
  if (cache.size > 40) cache.clear();
  const pattern = ctx.createPattern(tile, 'repeat')!;
  cache.set(key, pattern);
  return pattern;
}
