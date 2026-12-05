/** A pixel with more alpha than this on the line-art layer is a line; fills stop there. */
export const LINE_ALPHA = 40;
/** How far from a tap, in pixels, a fill looks for open paper when the tap lands on a line. */
export const SEED_RADIUS = 6;

/** The seed search radius for a screen's pixel density: about 3 CSS pixels. */
export const seedRadius = (dpr: number) => Math.max(3, Math.round(3 * dpr));

type Rgba = Uint8ClampedArray;

const free = (d: Rgba, i: number) => d[i * 4 + 3] <= LINE_ALPHA;

/** The open pixel nearest (x, y) within radius, or null if the tap and its surroundings are all line. */
export function nearestFree(d: Rgba, w: number, h: number, x: number, y: number, radius = SEED_RADIUS): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const px = x + dx, py = y + dy;
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      const dd = dx * dx + dy * dy;
      if (dd < bestD && dd <= radius * radius && free(d, py * w + px)) {
        bestD = dd;
        best = { x: px, y: py };
      }
    }
  }
  return best;
}

/** The open region connected to (sx, sy): 1 where filled. Scanline flood fill, 4-connected. */
export function floodRegion(d: Rgba, w: number, h: number, sx: number, sy: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h || !free(d, sy * w + sx)) return mask;
  const stack: number[] = [sx, sy];
  while (stack.length) {
    const y = stack.pop()!;
    let x = stack.pop()!;
    let i = y * w + x;
    if (mask[i] || !free(d, i)) continue;
    while (x > 0 && !mask[i - 1] && free(d, i - 1)) { x--; i--; }
    let up = false, down = false;
    while (x < w && !mask[i] && free(d, i)) {
      mask[i] = 1;
      if (y > 0) {
        const o = !mask[i - w] && free(d, i - w);
        if (o && !up) stack.push(x, y - 1);
        up = o;
      }
      if (y < h - 1) {
        const o = !mask[i + w] && free(d, i + w);
        if (o && !down) stack.push(x, y + 1);
        down = o;
      }
      x++; i++;
    }
  }
  return mask;
}

/** Grow a mask by r pixels, so a fill runs under the soft edge of the line that bounds it. */
export function grow(mask: Uint8Array, w: number, h: number, r: number): Uint8Array {
  let cur = mask;
  for (let n = 0; n < r; n++) {
    const next = Uint8Array.from(cur);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (cur[i]) continue;
        if ((x > 0 && cur[i - 1]) || (x < w - 1 && cur[i + 1]) || (y > 0 && cur[i - w]) || (y < h - 1 && cur[i + w])) next[i] = 1;
      }
    }
    cur = next;
  }
  return cur;
}

/** Smallest box holding every set pixel, or null for an empty mask. */
export function maskBounds(mask: Uint8Array, w: number, h: number): { x: number; y: number; w: number; h: number } | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
