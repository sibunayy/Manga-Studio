import { describe, expect, it } from 'vitest';
import { basis, circle3, dot, ellipseRatio, hull, norm, rad, rot, toScreen, unrot, type View, type V3 } from '../../src/figures/geom';

const view: View = { yaw: rad(30), pitch: rad(20), D: 4, s: 80, cx: 160, cy: 100 };

describe('figure geometry', () => {
  it('unrot undoes rot', () => {
    const p: V3 = [0.3, -0.7, 0.4];
    const q = unrot(rot(p, view), view);
    expect(q[0]).toBeCloseTo(p[0]);
    expect(q[1]).toBeCloseTo(p[1]);
    expect(q[2]).toBeCloseTo(p[2]);
  });
  it('the origin lands on the screen centre', () => {
    const [x, y] = toScreen([0, 0, 0], view);
    expect(x).toBeCloseTo(160);
    expect(y).toBeCloseTo(100);
  });
  it('basis vectors are unit length and perpendicular to the normal', () => {
    const n = norm([0.2, 0.9, 0.3]);
    const [a, b] = basis(n);
    expect(Math.hypot(...a)).toBeCloseTo(1);
    expect(dot(a, n)).toBeCloseTo(0);
    expect(dot(b, n)).toBeCloseTo(0);
    expect(dot(a, b)).toBeCloseTo(0);
  });
  it('a circle facing the viewer is round and an edge-on circle is flat', () => {
    const ortho: View = { ...view, yaw: 0, pitch: 0, D: null };
    const face = circle3([0, 0, 0], 1, [1, 0, 0], [0, 1, 0]).map((p) => toScreen(p, ortho));
    const edge = circle3([0, 0, 0], 1, [1, 0, 0], [0, 0, 1]).map((p) => toScreen(p, ortho));
    expect(ellipseRatio(face)).toBeGreaterThan(0.98);
    expect(ellipseRatio(edge)).toBeLessThan(0.05);
  });
  it('under perspective the far end of a cylinder is rounder than the near end', () => {
    const v: View = { yaw: rad(-35), pitch: rad(22), D: 3.2, s: 70, cx: 160, cy: 100 };
    const [u, w] = basis([1, 0, 0]);
    const near = circle3([-1.1, 0, 0], 0.6, u, w).map((p) => toScreen(p, v));
    const far = circle3([1.1, 0, 0], 0.6, u, w).map((p) => toScreen(p, v));
    const nearC = rot([-1.1, 0, 0], v)[2];
    const farC = rot([1.1, 0, 0], v)[2];
    const [nearEnd, farEnd] = nearC > farC ? [near, far] : [far, near];
    expect(ellipseRatio(farEnd)).toBeGreaterThan(ellipseRatio(nearEnd));
  });
  it('hull of a square with an inner point is the square', () => {
    expect(hull([[0, 0], [4, 0], [4, 4], [0, 4], [2, 2]]).length).toBe(4);
  });
});
