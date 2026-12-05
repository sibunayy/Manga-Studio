import { describe, it, expect } from 'vitest';
import { generateReference, type ReferenceParams } from '../../src/reference/params';
import { mulberry32 } from '../../src/reference/rng';

const angleDiff = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

describe('mulberry32', () => {
  it('is deterministic and in [0,1)', () => {
    const a = mulberry32(42), b = mulberry32(42);
    for (let i = 0; i < 100; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('generateReference', () => {
  it('same seed gives same params', () => {
    expect(generateReference('box', 7)).toEqual(generateReference('box', 7));
  });

  it('all values within ranges', () => {
    for (let s = 0; s < 500; s++) {
      const p = generateReference('mixed', s);
      expect(p.camera.azimuthDeg).toBeGreaterThanOrEqual(0);
      expect(p.camera.azimuthDeg).toBeLessThan(360);
      expect(p.camera.elevationDeg).toBeGreaterThanOrEqual(-30);
      expect(p.camera.elevationDeg).toBeLessThanOrEqual(50);
      expect(p.camera.distance).toBeGreaterThanOrEqual(4);
      expect(p.camera.distance).toBeLessThanOrEqual(7);
      expect(p.light.azimuthDeg).toBeGreaterThanOrEqual(0);
      expect(p.light.azimuthDeg).toBeLessThan(360);
      expect(p.light.elevationDeg).toBeGreaterThanOrEqual(15);
      expect(p.light.elevationDeg).toBeLessThanOrEqual(75);
      for (const sh of p.shapes.filter((x) => x.kind === 'box')) {
        for (const side of sh.size) {
          expect(side).toBeGreaterThanOrEqual(0.6);
          expect(side).toBeLessThanOrEqual(1.6);
        }
      }
    }
  });

  it('consecutive calls with previous never repeat angle, light or size', () => {
    for (let chain = 0; chain < 500; chain++) {
      let prev: ReferenceParams | undefined;
      for (let step = 0; step < 3; step++) {
        const p = generateReference('box', chain * 10 + step, prev);
        if (prev) {
          expect(angleDiff(p.camera.azimuthDeg, prev.camera.azimuthDeg)).toBeGreaterThanOrEqual(30);
          expect(angleDiff(p.light.azimuthDeg, prev.light.azimuthDeg)).toBeGreaterThanOrEqual(45);
          expect(p.shapes[0].size).not.toEqual(prev.shapes[0].size);
        }
        prev = p;
      }
    }
  });

  it("'mixed' yields 2–3 shapes", () => {
    for (let s = 0; s < 100; s++) {
      const n = generateReference('mixed', s).shapes.length;
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(3);
    }
  });

  it("'none' yields zero shapes", () => {
    expect(generateReference('none', 3).shapes).toEqual([]);
  });

  it('single kinds yield one shape of that kind', () => {
    expect(generateReference('sphere', 1).shapes.map((s) => s.kind)).toEqual(['sphere']);
    expect(generateReference('cylinder', 1).shapes.map((s) => s.kind)).toEqual(['cylinder']);
  });
});
