import { mulberry32 } from './rng';
import { poseDistance, rollFigure } from './figure/generate';
import type { FigureParams } from './figure/types';

export type ReferenceKind = 'none' | 'box' | 'sphere' | 'cylinder' | 'mixed' | 'figure';
export type Vec3 = [number, number, number];

export interface Shape {
  kind: 'box' | 'sphere' | 'cylinder';
  size: Vec3;
  position: Vec3;
  rotation: Vec3;
}

export interface ReferenceParams {
  seed: number;
  shapes: Shape[];
  /** Set for the 'figure' kind: a posable mannequin built from stacked forms instead of loose shapes. */
  figure?: FigureParams;
  camera: { azimuthDeg: number; elevationDeg: number; distance: number };
  light: { azimuthDeg: number; elevationDeg: number };
}

const SINGLE_KINDS: Shape['kind'][] = ['box', 'sphere', 'cylinder'];

function between(r: () => number, min: number, max: number): number {
  return Math.round((min + r() * (max - min)) * 1000) / 1000;
}

function angleDiff(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

function makeShape(r: () => number, kind: Shape['kind'], position: Vec3): Shape {
  let size: Vec3;
  if (kind === 'box') size = [between(r, 0.6, 1.6), between(r, 0.6, 1.6), between(r, 0.6, 1.6)];
  else if (kind === 'sphere') {
    const d = between(r, 0.8, 1.6);
    size = [d, d, d];
  } else {
    const d = between(r, 0.5, 1.1);
    size = [d, between(r, 0.8, 1.8), d];
  }
  const rotation: Vec3 = [between(r, -0.6, 0.6), between(r, 0, Math.PI), between(r, -0.6, 0.6)];
  return { kind, size, position, rotation };
}

function roll(kind: ReferenceKind, seed: number): ReferenceParams {
  const r = mulberry32(seed);
  // A standing figure is much taller than a primitive, so it needs more room and gentler angles.
  const camera = kind === 'figure'
    ? { azimuthDeg: between(r, 0, 359.999), elevationDeg: between(r, -10, 35), distance: between(r, 5.8, 7.5) }
    : { azimuthDeg: between(r, 0, 359.999), elevationDeg: between(r, -30, 50), distance: between(r, 4, 7) };
  const light = { azimuthDeg: between(r, 0, 359.999), elevationDeg: between(r, 15, 75) };
  let shapes: Shape[] = [];
  let figure: FigureParams | undefined;
  if (kind === 'figure') {
    figure = rollFigure(r);
  } else if (kind === 'mixed') {
    const count = 2 + Math.floor(r() * 2);
    shapes = Array.from({ length: count }, (_, i) => {
      const k = SINGLE_KINDS[Math.floor(r() * 3)];
      const x = (i - (count - 1) / 2) * 1.4;
      return makeShape(r, k, [x, 0, between(r, -0.4, 0.4)]);
    });
  } else if (kind !== 'none') {
    shapes = [makeShape(r, kind, [0, 0, 0])];
  }
  return figure ? { seed, shapes, figure, camera, light } : { seed, shapes, camera, light };
}

function differs(p: ReferenceParams, prev: ReferenceParams): boolean {
  if (angleDiff(p.camera.azimuthDeg, prev.camera.azimuthDeg) < 30) return false;
  if (angleDiff(p.light.azimuthDeg, prev.light.azimuthDeg) < 45) return false;
  const a = p.shapes[0]?.size, b = prev.shapes[0]?.size;
  if (a && b && a.every((v, i) => v === b[i])) return false;
  if (p.figure && prev.figure && poseDistance(p.figure.pose, prev.figure.pose) < 1.5) return false;
  return true;
}

export function generateReference(kind: ReferenceKind, seed: number, previous?: ReferenceParams): ReferenceParams {
  let n = 0;
  let p = roll(kind, seed);
  while (previous && !differs(p, previous) && n < 1000) {
    n++;
    p = roll(kind, seed + n);
  }
  return p;
}
