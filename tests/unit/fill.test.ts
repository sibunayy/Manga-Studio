import { describe, it, expect } from 'vitest';
import { floodRegion, grow, LINE_ALPHA, maskBounds, nearestFree } from '../../src/canvas/fill';

const W = 20, H = 20;

/** An RGBA buffer with an opaque line box from (4,4) to (15,15), one pixel thick. */
function box(gapAt?: [number, number]) {
  const d = new Uint8ClampedArray(W * H * 4);
  const ink = (x: number, y: number) => { d[(y * W + x) * 4 + 3] = 255; };
  for (let i = 4; i <= 15; i++) { ink(i, 4); ink(i, 15); ink(4, i); ink(15, i); }
  if (gapAt) d[(gapAt[1] * W + gapAt[0]) * 4 + 3] = 0;
  return d;
}
const count = (m: Uint8Array) => m.reduce((n, v) => n + v, 0);

describe('floodRegion', () => {
  it('fills the inside of a closed shape and stops at its line', () => {
    const m = floodRegion(box(), W, H, 10, 10);
    expect(count(m)).toBe(10 * 10);
    expect(m[10 * W + 10]).toBe(1);
    expect(m[4 * W + 4]).toBe(0);
    expect(m[1 * W + 1]).toBe(0);
  });
  it('fills the outside of the shape from a tap outside it', () => {
    const m = floodRegion(box(), W, H, 1, 1);
    expect(count(m)).toBe(W * H - 12 * 12);
    expect(m[10 * W + 10]).toBe(0);
  });
  it('leaks through a gap in the outline', () => {
    const m = floodRegion(box([10, 4]), W, H, 10, 10);
    expect(count(m)).toBeGreaterThan(10 * 10);
    expect(m[1 * W + 1]).toBe(1);
  });
  it('treats faint antialiasing as open paper but a firm line as a wall', () => {
    const d = box();
    d[(4 * W + 8) * 4 + 3] = LINE_ALPHA; // soft edge: still open, so it leaks through that pixel
    expect(floodRegion(d, W, H, 10, 10)[1 * W + 1]).toBe(1);
    d[(4 * W + 8) * 4 + 3] = LINE_ALPHA + 1;
    expect(floodRegion(d, W, H, 10, 10)[1 * W + 1]).toBe(0);
  });
  it('fills nothing when the tap is on a line', () => {
    expect(count(floodRegion(box(), W, H, 4, 8))).toBe(0);
  });
});

describe('nearestFree', () => {
  it('returns the tap itself on open paper', () => expect(nearestFree(box(), W, H, 10, 10, 3)).toEqual({ x: 10, y: 10 }));
  it('moves a tap on a line to the nearest open pixel', () => {
    const p = nearestFree(box(), W, H, 4, 8, 3)!;
    expect(Math.abs(p.x - 4)).toBe(1);
    expect(p.y).toBe(8);
  });
  it('gives up when everything near is line', () => {
    const d = new Uint8ClampedArray(W * H * 4).fill(255);
    expect(nearestFree(d, W, H, 10, 10, 3)).toBeNull();
  });
});

describe('grow and maskBounds', () => {
  it('grows a mask by one pixel per step, in four directions', () => {
    const m = new Uint8Array(W * H);
    m[10 * W + 10] = 1;
    expect(count(grow(m, W, H, 1))).toBe(5);
    expect(count(grow(m, W, H, 2))).toBe(13);
  });
  it('does not change the original mask', () => {
    const m = new Uint8Array(W * H);
    m[0] = 1;
    grow(m, W, H, 2);
    expect(count(m)).toBe(1);
  });
  it('reports the tight box of a mask, and null when empty', () => {
    const m = floodRegion(box(), W, H, 10, 10);
    expect(maskBounds(m, W, H)).toEqual({ x: 5, y: 5, w: 10, h: 10 });
    expect(maskBounds(new Uint8Array(W * H), W, H)).toBeNull();
  });
});
