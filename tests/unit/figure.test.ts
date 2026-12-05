import { describe, expect, it } from 'vitest';
import { generateReference } from '../../src/reference/params';
import { buildFigure, FIGURE_HEIGHT } from '../../src/reference/figure/rig';
import { clampProportions, DEFAULT_PROPORTIONS, PROPORTION_KEYS, PROPORTION_RANGES, rollProportions } from '../../src/reference/figure/proportions';
import { poseDistance, REST_POSE } from '../../src/reference/figure/generate';
import { constructionLines } from '../../src/reference/construction';
import type { FigureParams, Pose } from '../../src/reference/figure/types';
import { mulberry32 } from '../../src/reference/rng';

const ZERO: Pose = {
  root: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  armL: { joint: [0, 0, 0], bend: 0 }, armR: { joint: [0, 0, 0], bend: 0 },
  legL: { joint: [0, 0, 0], bend: 0 }, legR: { joint: [0, 0, 0], bend: 0 },
};
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const figure = (seed: number): FigureParams => {
  const f = generateReference('figure', seed).figure;
  if (!f) throw new Error('no figure');
  return f;
};

describe('figure reference', () => {
  it('is deterministic and uses a figure instead of shapes', () => {
    const a = generateReference('figure', 5);
    expect(a).toEqual(generateReference('figure', 5));
    expect(a.shapes).toEqual([]);
    expect(a.figure).toBeDefined();
  });

  it('leaves the primitive kinds without a figure', () => {
    for (const k of ['box', 'sphere', 'cylinder', 'mixed'] as const) expect(generateReference(k, 2).figure).toBeUndefined();
  });

  it('varies pose, angle and light across seeds', () => {
    const refs = Array.from({ length: 20 }, (_, s) => generateReference('figure', s));
    expect(new Set(refs.map((r) => JSON.stringify(r.figure!.pose))).size).toBe(20);
    expect(new Set(refs.map((r) => r.camera.azimuthDeg)).size).toBe(20);
    expect(new Set(refs.map((r) => r.light.azimuthDeg)).size).toBe(20);
  });

  it('frames the figure from far enough away to see all of it, further than a primitive', () => {
    for (let s = 0; s < 50; s++) expect(generateReference('figure', s).camera.distance).toBeGreaterThanOrEqual(5.8);
  });

  it('asks for a clearly different pose, angle and light when a new reference replaces one', () => {
    for (let s = 0; s < 40; s++) {
      const prev = generateReference('figure', s);
      const next = generateReference('figure', s, prev);
      expect(poseDistance(next.figure!.pose, prev.figure!.pose)).toBeGreaterThanOrEqual(1.5);
    }
  });

  it('keeps every random pose within what a body can do', () => {
    for (let s = 0; s < 200; s++) {
      const { pose } = figure(s);
      for (const l of [pose.armL, pose.armR, pose.legL, pose.legR]) {
        expect(l.bend).toBeGreaterThanOrEqual(0);
        expect(l.bend).toBeLessThanOrEqual(1.1);
        expect(l.joint[2]).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('buildFigure', () => {
  it('stands floor to crown at the fixed height, measured in the chosen number of heads', () => {
    for (const heads of [6, 7.5, 9]) {
      const m = buildFigure({ proportions: { ...DEFAULT_PROPORTIONS, heads }, pose: ZERO });
      const top = m.joints.crown[1];
      const floor = Math.min(m.joints.soleL[1], m.joints.soleR[1]);
      expect(top - floor).toBeCloseTo(FIGURE_HEIGHT, 6);
      const head = dist(m.joints.head, m.joints.crown);
      expect((top - floor) / head).toBeCloseTo(heads, 6);
    }
  });

  it('puts the hips at the leg-length share of the height', () => {
    const m = buildFigure({ proportions: { ...DEFAULT_PROPORTIONS, legs: 0.5 }, pose: ZERO });
    expect(m.joints.hipL[1] - m.joints.soleL[1]).toBeCloseTo(0.5 * FIGURE_HEIGHT, 6);
  });

  it('gives left and right limbs the same lengths in any pose and any proportions', () => {
    for (let s = 0; s < 100; s++) {
      const fig = { ...figure(s), proportions: rollProportions(mulberry32(s + 1000)) };
      const j = buildFigure(fig).joints;
      for (const [a, b] of [['shoulder', 'elbow'], ['elbow', 'wrist'], ['wrist', 'tip'], ['hip', 'knee'], ['knee', 'ankle']]) {
        expect(dist(j[a + 'L'], j[b + 'L'])).toBeCloseTo(dist(j[a + 'R'], j[b + 'R']), 6);
      }
    }
  });

  it('mirrors a symmetric pose across the body', () => {
    const j = buildFigure({ proportions: DEFAULT_PROPORTIONS, pose: REST_POSE }).joints;
    for (const name of ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle']) {
      expect(j[name + 'L'][0]).toBeCloseTo(-j[name + 'R'][0], 6);
      expect(j[name + 'L'][1]).toBeCloseTo(j[name + 'R'][1], 6);
      expect(j[name + 'L'][2]).toBeCloseTo(j[name + 'R'][2], 6);
    }
  });

  it('bends knees and elbows the way a body does', () => {
    const pose: Pose = { ...ZERO, armL: { joint: [0, 0, 0], bend: 1.2 }, legL: { joint: [0, 0, 0], bend: 1.2 } };
    const j = buildFigure({ proportions: DEFAULT_PROPORTIONS, pose }).joints;
    expect(j.wristL[2]).toBeGreaterThan(j.elbowL[2]); // forearm comes forward
    expect(j.ankleL[2]).toBeLessThan(j.kneeL[2]); // shin goes back
  });

  it('centres every random figure on the origin so the camera frames it', () => {
    for (let s = 0; s < 50; s++) {
      const ys = Object.values(buildFigure(figure(s)).joints).map((p) => p[1]);
      expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(0, 6);
    }
  });

  it('turns slider changes into a different body without changing the pose', () => {
    const base = figure(3);
    const tall = buildFigure({ ...base, proportions: { ...base.proportions, heads: 9 } });
    const short = buildFigure({ ...base, proportions: { ...base.proportions, heads: 6 } });
    expect(dist(tall.joints.head, tall.joints.crown)).toBeLessThan(dist(short.joints.head, short.joints.crown));
  });

  it('only produces finite numbers', () => {
    for (let s = 0; s < 50; s++) {
      for (const p of buildFigure(figure(s)).parts) {
        for (const v of [...p.size, ...p.position, ...p.rotation]) expect(Number.isFinite(v)).toBe(true);
      }
    }
  });
});

describe('proportions', () => {
  it('clamps to the slider range and fills gaps from the default', () => {
    expect(clampProportions({ heads: 99, legs: -1 })).toEqual({ ...DEFAULT_PROPORTIONS, heads: 9, legs: 0.42 });
    expect(clampProportions({ heads: NaN })).toEqual(DEFAULT_PROPORTIONS);
  });

  it('rolls inside the slider range', () => {
    for (let s = 0; s < 100; s++) {
      const p = rollProportions(mulberry32(s));
      for (const k of PROPORTION_KEYS) {
        expect(p[k]).toBeGreaterThanOrEqual(PROPORTION_RANGES[k].min);
        expect(p[k]).toBeLessThanOrEqual(PROPORTION_RANGES[k].max);
      }
    }
  });
});

describe('figure construction lines', () => {
  it('draws the forms and a gesture line, all finite', () => {
    const p = generateReference('figure', 4);
    const lines = constructionLines(p);
    expect(lines.length).toBeGreaterThan(40);
    for (const l of lines) for (const [x, y] of l) expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
  });

  it('follows the camera and the sliders', () => {
    const p = generateReference('figure', 4);
    const a = constructionLines(p);
    expect(constructionLines(p, { camera: { ...p.camera, azimuthDeg: (p.camera.azimuthDeg + 90) % 360 } })).not.toEqual(a);
    expect(constructionLines({ ...p, figure: { ...p.figure!, proportions: { ...p.figure!.proportions, build: 1.4 } } })).not.toEqual(a);
  });

  it('adds light lines only when asked, and only for the head', () => {
    const p = generateReference('figure', 4);
    expect(constructionLines(p, { light: true }).length).toBe(constructionLines(p).length + 2);
  });
});
