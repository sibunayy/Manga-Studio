import { describe, it, expect } from 'vitest';
import { constructionLines } from '../../src/reference/construction';
import { generateReference } from '../../src/reference/params';

describe('constructionLines', () => {
  it('box gives 12 segments', () => {
    const lines = constructionLines(generateReference('box', 3));
    expect(lines.length).toBe(12);
    for (const l of lines) expect(l.length).toBe(2);
  });

  it('sphere silhouette is a closed polyline', () => {
    const [silhouette] = constructionLines(generateReference('sphere', 3));
    expect(silhouette.length).toBeGreaterThan(16);
    expect(silhouette[0][0]).toBeCloseTo(silhouette[silhouette.length - 1][0]);
    expect(silhouette[0][1]).toBeCloseTo(silhouette[silhouette.length - 1][1]);
  });

  it('sphere gives a silhouette plus 2 contour ellipses', () => {
    expect(constructionLines(generateReference('sphere', 3)).length).toBe(3);
  });

  it('cylinder gives 2 end ellipses and 2 sides', () => {
    expect(constructionLines(generateReference('cylinder', 3)).length).toBe(4);
  });

  it('light option adds an arrow and a terminator per sphere', () => {
    const p = generateReference('sphere', 3);
    expect(constructionLines(p, { light: true }).length).toBe(5);
  });

  it('all points are finite numbers', () => {
    for (const l of constructionLines(generateReference('mixed', 9), { light: true }))
      for (const [x, y] of l) {
        expect(Number.isFinite(x)).toBe(true);
        expect(Number.isFinite(y)).toBe(true);
      }
  });

  it('a different camera changes the projection', () => {
    const p = generateReference('box', 3);
    const a = constructionLines(p);
    const b = constructionLines(p, { camera: { ...p.camera, azimuthDeg: (p.camera.azimuthDeg + 90) % 360 } });
    expect(b).not.toEqual(a);
  });
});
