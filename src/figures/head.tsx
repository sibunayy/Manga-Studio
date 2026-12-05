import type { ReactNode } from 'react';
import { path, proj, rad, rot, runs, toScreen, type P2, type V3, type View } from './geom';
import { C, Line, SphereGeom, smooth } from './kit';

/**
 * A Loomis-style head: a unit ball with the sides sliced off and a jaw hung below.
 * Everything is defined in head space (x to the character's left, y up, z out of the face)
 * and turned by `yaw` and `pitch`, so one set of points serves every angle.
 * Thirds: hairline, brow, nose line and chin are equally spaced (0.667 apart).
 */

export interface HeadShow {
  centre?: boolean;
  brow?: boolean;
  cuts?: boolean;
  jaw?: boolean;
  thirds?: boolean;
  eyeLine?: boolean;
  eyes?: boolean;
  nose?: boolean;
  mouth?: boolean;
  ears?: boolean;
}

export interface HeadOpts {
  yaw?: number; // degrees, positive turns the face toward the viewer's right
  pitch?: number; // degrees, positive looks down
  s?: number;
  cx?: number;
  cy?: number;
  show?: HeadShow;
  weight?: number;
  /** Draw the ball and every guide faint, to sit behind the next layer. */
  faint?: boolean;
}

export const THIRD = 2 / 3;
const CUT = 0.72;

export function headView(o: HeadOpts): View {
  return { yaw: rad(o.yaw ?? 0), pitch: rad(o.pitch ?? 0), D: null, s: o.s ?? 52, cx: o.cx ?? 160, cy: o.cy ?? 76 };
}

/** Point on the unit ball at head-space x and y (z comes out of the surface). */
const onBall = (x: number, y: number): V3 => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];

/** Visible part of a 3D polyline as a path string. */
function visiblePath(pts: V3[], v: View, minZ = 0): string {
  const cam = pts.map((p) => ({ z: rot(p, v)[2], p: toScreen(p, v) }));
  return runs(cam, (q) => q.z > minZ)
    .filter((r) => r.visible)
    .map((r) => path(r.pts.map((q) => q.p)))
    .join('');
}

const sweep = (n: number, f: (t: number) => V3): V3[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** A horizontal ring on the face at height y, radius rho, spanning angle phi0..phi1 (degrees). */
function ring(y: number, rho: number, phi0: number, phi1: number): V3[] {
  return sweep(24, (t) => {
    const phi = rad(phi0 + (phi1 - phi0) * t);
    return [rho * Math.sin(phi), y, rho * Math.cos(phi)];
  });
}

export function Head(o: HeadOpts) {
  const v = headView(o);
  const s = v.s;
  const w = o.weight ?? 3;
  const ink = o.faint ? C.faint : C.ink;
  const guide = o.faint ? C.faint : C.guide;
  const show = o.show ?? {};
  const sg = new SphereGeom([0, 0, 0], 1, v);
  const ctr = sg.center;
  const out: ReactNode[] = [];

  out.push(<circle key="ball" cx={ctr[0]} cy={ctr[1]} r={s} fill={C.paper} stroke={ink} strokeWidth={w} />);

  if (show.cuts) {
    for (const side of [1, -1]) {
      const N: V3 = [side, 0, 0];
      const facing = rot(N, v)[2];
      const rho = Math.sqrt(1 - CUT * CUT);
      const disc = sweep(48, (t) => [side * CUT, rho * Math.cos(t * Math.PI * 2), rho * Math.sin(t * Math.PI * 2)]).map((p) => toScreen(p, v));
      out.push(<path key={`cut${side}`} d={path(disc, true)} fill={facing > 0.05 ? C.halftone : 'none'} stroke={guide} strokeWidth={2.2} strokeDasharray={facing > 0 ? undefined : '5 4'} opacity={facing > -0.05 ? 1 : 0.5} />);
    }
  }
  if (show.brow) {
    const p = sg.contour(rot([0, 1, 0], v), 0);
    out.push(<Line key="brow" d={p.solid} w={2.4} color={guide} />, <Line key="browd" d={p.dashed} w={1.8} color={guide} dash="3 4" op={0.5} />);
  }
  if (show.centre) {
    const p = sg.contour(rot([1, 0, 0], v), 0);
    out.push(<Line key="centre" d={p.solid} w={2.4} color={guide} />, <Line key="centred" d={p.dashed} w={1.8} color={guide} dash="3 4" op={0.5} />);
  }
  if (show.thirds) {
    out.push(<Line key="hair" d={visiblePath(ring(THIRD, Math.sqrt(1 - THIRD * THIRD), -80, 80), v)} w={2.2} color={guide} />);
    out.push(<Line key="nose" d={visiblePath(ring(-THIRD, Math.sqrt(1 - THIRD * THIRD), -62, 62), v)} w={2.2} color={guide} />);
    out.push(<Line key="chinl" d={visiblePath(ring(-2 * THIRD, 0.56, -38, 38), v)} w={2.2} color={guide} />);
  }
  if (show.jaw) {
    for (const side of [1, -1]) {
      const pts: V3[] = [
        [side * CUT, -0.05, 0.1],
        [side * 0.68, -0.6, 0.25],
        [side * 0.44, -1.12, 0.46],
        [side * 0.14, -1.31, 0.55],
      ];
      const sp = pts.map((p) => toScreen(p, v));
      const hidden = rot(pts[2], v)[2] < -0.05;
      out.push(<Line key={`jaw${side}`} d={smooth(sp)} w={w} color={ink} dash={hidden ? '5 4' : undefined} op={hidden ? 0.5 : 1} />);
    }
    const chin = toScreen([0, -2 * THIRD, 0.56], v);
    const chinL = toScreen([-0.14, -1.31, 0.55], v);
    const chinR = toScreen([0.14, -1.31, 0.55], v);
    out.push(<Line key="chin" d={smooth([chinL, chin, chinR])} w={w} color={ink} />);
  }
  if (show.eyeLine) {
    out.push(<Line key="eyeline" d={visiblePath(sweep(24, (t) => onBall(-0.8 + 1.6 * t, -0.3)), v)} w={1.8} color={guide} dash="6 5" />);
  }
  if (show.eyes) {
    for (const side of [1, -1]) {
      const pts = sweep(28, (t) => onBall(side * 0.34 + 0.17 * Math.cos(t * Math.PI * 2), -0.3 + 0.13 * Math.sin(t * Math.PI * 2)));
      const closed = visiblePath(pts, v);
      if (closed) out.push(<path key={`eye${side}`} d={closed} fill="none" stroke={ink} strokeWidth={w * 0.85} strokeLinecap="round" />);
    }
  }
  if (show.nose) {
    out.push(<Line key="nosetick" d={visiblePath(sweep(6, (t) => onBall(0, -0.5 - 0.15 * t)), v)} w={w * 0.8} color={ink} />);
  }
  if (show.mouth) {
    out.push(<Line key="mouth" d={visiblePath(ring(-0.92, 0.7, -20, 20), v)} w={w * 0.85} color={ink} />);
  }
  if (show.ears) {
    for (const side of [1, -1]) {
      if (rot([side, 0, 0], v)[2] < -0.15) continue;
      const pts = sweep(28, (t) => [side * (CUT + 0.06), -0.33 + 0.3 * Math.cos(t * Math.PI * 2), -0.12 + 0.17 * Math.sin(t * Math.PI * 2)] as V3).map((p) => toScreen(p, v));
      out.push(<path key={`ear${side}`} d={path(pts, true)} fill={C.paper} stroke={ink} strokeWidth={w * 0.85} />);
    }
  }
  return <g>{out}</g>;
}

/** Screen position of a head-space point, for markers and labels. */
export function headPoint(o: HeadOpts, p: V3): P2 {
  return proj(rot(p, headView(o)), headView(o));
}
