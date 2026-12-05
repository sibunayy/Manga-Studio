import type { ReactNode } from 'react';
import { add, basis, circle3, cross, dot, hull, mul, norm, path, proj, rot, runs, sub, toScreen, unrot, type P2, type V3, type View } from './geom';

export const C = {
  ink: '#17181B',
  guide: '#3D8BFF',
  guideSoft: '#9CC3FF',
  hint: '#E5483F',
  faint: '#CBCFD8',
  paper: '#FFFFFF',
  halftone: '#E3E6ED',
  flat: '#B0B5C1',
  core: '#6F7583',
  cast: '#9399A6',
  dark: '#4A4F5B',
  reflect: '#C9CDD6',
  ground: '#F1F2F6',
};

export const W = 320;
export const H = 200;

/* ---------- small 2D helpers ---------- */

export function Line({ d, color = C.ink, w = 3, dash, op = 1, arrow }: { d: string; color?: string; w?: number; dash?: string; op?: number; arrow?: boolean }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} opacity={op} markerEnd={arrow ? `url(#fg-arrow-${color.slice(1)})` : undefined} />;
}

export function Dot({ x, y, r = 4.5, color = C.ink, ring }: { x: number; y: number; r?: number; color?: string; ring?: boolean }) {
  return (
    <g>
      {ring && <circle cx={x} cy={y} r={r + 5} fill="none" stroke={color} strokeWidth={1.5} opacity={0.35} />}
      <circle cx={x} cy={y} r={r} fill={color} />
    </g>
  );
}

export function Label({ x, y, text, anchor = 'middle', color = C.core, size = 11, weight = 600 }: { x: number; y: number; text: string; anchor?: 'start' | 'middle' | 'end'; color?: string; size?: number; weight?: number }) {
  return (
    <text className="figure-label" x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={weight} fill={color} fontFamily="-apple-system, system-ui, sans-serif">
      {text}
    </text>
  );
}

/** A numbered callout that matches the numbered notes under an annotated figure. */
export function Marker({ n, x, y, tx, ty }: { n: number; x: number; y: number; tx?: number; ty?: number }) {
  return (
    <g>
      {tx != null && ty != null && <line x1={x} y1={y} x2={tx} y2={ty} stroke={C.hint} strokeWidth={1.6} />}
      {tx != null && ty != null && <circle cx={tx} cy={ty} r={2.6} fill={C.hint} />}
      <circle cx={x} cy={y} r={10} fill={C.hint} />
      <text x={x} y={y + 4.2} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff" fontFamily="-apple-system, system-ui, sans-serif">
        {n}
      </text>
    </g>
  );
}

/** Smooth path through points (Catmull-Rom converted to cubic Béziers). */
export function smooth(pts: P2[]): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1: P2 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: P2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Deterministic wobble for "shaky line" examples. */
export function wobble(a: P2, b: P2, amp: number, n = 14, seed = 3): P2[] {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647 - 0.5;
  };
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const o = rnd() * amp * 2;
    out.push([a[0] + dx * t + nx * o, a[1] + dy * t + ny * o]);
  }
  return out;
}

export function Ellipse2({ cx, cy, rx, ry, rotate = 0, color = C.ink, w = 3, dash, op = 1 }: { cx: number; cy: number; rx: number; ry: number; rotate?: number; color?: string; w?: number; dash?: string; op?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rotate} ${cx} ${cy})`} fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash} opacity={op} />;
}

export function Defs() {
  const arrow = (color: string) => (
    <marker key={color} id={`fg-arrow-${color.slice(1)}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M1 1.5L9 5L1 8.5" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </marker>
  );
  return (
    <defs>
      {[C.ink, C.guide, C.hint, C.core].map(arrow)}
      <pattern id="fg-tone" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="2.5" cy="2.5" r="1.05" fill={C.ink} opacity="0.55" />
      </pattern>
    </defs>
  );
}

/* ---------- 3D scenes ---------- */

export interface Pt3 {
  n: V3; // unit direction from the sphere centre (camera space)
  p: P2; // screen position
}

/** Contiguous run of samples satisfying `pred`, rotated so it does not wrap around the ring's start. */
export function arcWhere<T>(samples: T[], pred: (s: T) => boolean): T[] {
  const m = samples.length - 1; // last equals first for closed rings
  const ring = samples.slice(0, m);
  const idx = ring.findIndex((s) => !pred(s));
  if (idx < 0) return [...ring, ring[0]];
  const re = [...ring.slice(idx), ...ring.slice(0, idx)];
  const out: T[] = [];
  let started = false;
  for (const s of re) {
    if (pred(s)) {
      started = true;
      out.push(s);
    } else if (started) break;
  }
  return out;
}

export class SphereGeom {
  constructor(public Cc: V3, public r: number, public v: View) {}

  at(n: V3): P2 {
    return proj(add(this.Cc, mul(n, this.r)), this.v);
  }
  get center(): P2 {
    return proj(this.Cc, this.v);
  }
  get radius(): number {
    const k = this.v.D ? this.v.D / (this.v.D - this.Cc[2]) : 1;
    return this.r * this.v.s * k;
  }
  /** Circle on the sphere where n . N = l. */
  ring(N: V3, l: number, steps = 120): Pt3[] {
    const [a, b] = basis(N);
    const rho = Math.sqrt(Math.max(0, 1 - l * l));
    const out: Pt3[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const n = add(mul(N, l), add(mul(a, rho * Math.cos(t)), mul(b, rho * Math.sin(t))));
      out.push({ n, p: this.at(n) });
    }
    return out;
  }
  visibleArc(N: V3, l: number): P2[] {
    return arcWhere(this.ring(N, l), (s) => s.n[2] > 0).map((s) => s.p);
  }
  contour(N: V3, l: number): { solid: string; dashed: string } {
    const rs = runs(this.ring(N, l), (s) => s.n[2] > 0);
    return {
      solid: rs.filter((r) => r.visible).map((r) => path(r.pts.map((s) => s.p))).join(''),
      dashed: rs.filter((r) => !r.visible).map((r) => path(r.pts.map((s) => s.p))).join(''),
    };
  }
  silhouette(samples = 180): Pt3[] {
    const out: Pt3[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = (i / samples) * Math.PI * 2;
      const n: V3 = [Math.cos(t), Math.sin(t), 0];
      out.push({ n, p: this.at(n) });
    }
    return out;
  }
  /** Visible part of the band where lo <= n.L < hi. */
  band(L: V3, lo: number, hi: number): string {
    const A = lo <= -1 ? null : this.visibleArc(L, lo);
    const B = hi >= 1 ? null : this.visibleArc(L, hi);
    if (A === null && B === null) return '';
    if (A === null) return this.shadowSide(L, hi);
    if (B === null) return '';
    if (!A.length || !B.length) return '';
    return path([...A, ...[...B].reverse()], true);
  }
  /** Everything with n.L < l on the visible disc. */
  shadowSide(L: V3, l: number): string {
    const T = this.visibleArc(L, l);
    const sil = arcWhere(this.silhouette(), (s) => dot(s.n, L) < l).map((s) => s.p);
    if (!T.length || sil.length < 2) return '';
    const endT = T[T.length - 1];
    const d0 = Math.hypot(sil[0][0] - endT[0], sil[0][1] - endT[1]);
    const d1 = Math.hypot(sil[sil.length - 1][0] - endT[0], sil[sil.length - 1][1] - endT[1]);
    return path([...T, ...(d0 <= d1 ? sil : [...sil].reverse())], true);
  }
  /** A strip hugging the silhouette on the shadow side (reflected light). */
  rim(L: V3, maxDot: number, depth: number): string {
    const outer = arcWhere(this.silhouette(), (s) => dot(s.n, L) < maxDot).map((s) => s.p);
    const innerRing = this.ring([0, 0, 1], depth).map((s) => ({ ...s, ok: dot(s.n, L) < maxDot }));
    const inner = arcWhere(innerRing, (s) => s.ok).map((s) => s.p);
    if (outer.length < 2 || inner.length < 2) return '';
    const dir = (a: P2[], b: P2[]) => Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]);
    const inn = dir(outer, inner) <= dir(outer, [...inner].reverse()) ? [...inner].reverse() : inner;
    return path([...outer, ...inn], true);
  }
  /** Shadow on a ground plane (camera-space normal Ng, resting point G) cast along light L. */
  castPoints(L: V3, Ng: V3, G: V3, scale = 1): P2[] {
    const [a, b] = basis(L);
    const out: P2[] = [];
    const gs = proj(G, this.v);
    for (let i = 0; i < 72; i++) {
      const t = (i / 72) * Math.PI * 2;
      const q = add(this.Cc, mul(add(mul(a, Math.cos(t)), mul(b, Math.sin(t))), this.r));
      const k = dot(sub(q, G), Ng) / dot(L, Ng);
      const g = sub(q, mul(L, k));
      const s = proj(g, this.v);
      out.push([gs[0] + (s[0] - gs[0]) * scale, gs[1] + (s[1] - gs[1]) * scale]);
    }
    return out;
  }
}

export interface Box {
  c: V3; // world centre
  size: V3; // full extents
  turn?: number; // rotation about the vertical axis, radians
}

const FACES: { idx: [number, number, number, number]; n: V3 }[] = [
  { idx: [4, 5, 6, 7], n: [0, 0, 1] },
  { idx: [1, 0, 3, 2], n: [0, 0, -1] },
  { idx: [0, 4, 7, 3], n: [-1, 0, 0] },
  { idx: [5, 1, 2, 6], n: [1, 0, 0] },
  { idx: [3, 7, 6, 2], n: [0, 1, 0] },
  { idx: [0, 1, 5, 4], n: [0, -1, 0] },
];
const EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

export function turnY(p: V3, a: number): V3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
}

export class BoxGeom {
  world: V3[];
  cam: V3[];
  screen: P2[];
  faceVisible: boolean[];
  faceN: V3[]; // camera-space normals
  constructor(public b: Box, public v: View) {
    const [hx, hy, hz] = [b.size[0] / 2, b.size[1] / 2, b.size[2] / 2];
    const local: V3[] = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz],
    ];
    this.world = local.map((p) => add(turnY(p, b.turn ?? 0), b.c));
    this.cam = this.world.map((p) => rot(p, v));
    this.screen = this.cam.map((p) => proj(p, v));
    const eye: V3 = [0, 0, v.D ?? 1e6];
    this.faceN = FACES.map((f) => rot(turnY(f.n, b.turn ?? 0), v));
    this.faceVisible = FACES.map((f, i) => {
      const centre = f.idx.reduce((s, k) => add(s, this.cam[k]), [0, 0, 0] as V3).map((x) => x / 4) as V3;
      return dot(this.faceN[i], sub(eye, centre)) > 0;
    });
  }
  edgeVisible(e: [number, number]): boolean {
    return FACES.some((f, i) => this.faceVisible[i] && f.idx.includes(e[0]) && f.idx.includes(e[1]));
  }
  visibleEdges() {
    return EDGES.filter((e) => this.edgeVisible(e));
  }
  hiddenEdges() {
    return EDGES.filter((e) => !this.edgeVisible(e));
  }
  facePath(i: number): string {
    return path(FACES[i].idx.map((k) => this.screen[k]), true);
  }
  edgePath(e: [number, number]): string {
    return path([this.screen[e[0]], this.screen[e[1]]]);
  }
  /** Groups of four parallel edges: [x-edges, y-edges, z-edges]. */
  get groups(): [number, number][][] {
    return [
      [EDGES[0], EDGES[2], EDGES[4], EDGES[6]].map((e) => e) as [number, number][],
      [EDGES[8], EDGES[9], EDGES[10], EDGES[11]] as [number, number][],
      [EDGES[1], EDGES[3], EDGES[5], EDGES[7]] as [number, number][],
    ];
  }
  centreCam(): V3 {
    return rot(this.b.c, this.v);
  }
  /** Brightness of face i for light L (camera space). */
  lightOn(i: number, L: V3): number {
    return dot(this.faceN[i], L);
  }
  /** Where a visible group's parallel edges lead: extension segments toward the vanishing point. */
  convergence(group: number, frac = 0.55): string {
    const es = this.groups[group].filter((e) => this.edgeVisible(e) || true);
    const lines = es.map((e) => [this.screen[e[0]], this.screen[e[1]]] as [P2, P2]);
    const inter = (l1: [P2, P2], l2: [P2, P2]): P2 | null => {
      const [p1, p2] = l1;
      const [p3, p4] = l2;
      const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
      if (Math.abs(d) < 1e-3) return null;
      const a = p1[0] * p2[1] - p1[1] * p2[0];
      const b2 = p3[0] * p4[1] - p3[1] * p4[0];
      return [(a * (p3[0] - p4[0]) - (p1[0] - p2[0]) * b2) / d, (a * (p3[1] - p4[1]) - (p1[1] - p2[1]) * b2) / d];
    };
    let vp: P2 | null = null;
    for (let i = 0; i < lines.length && !vp; i++) for (let j = i + 1; j < lines.length && !vp; j++) vp = inter(lines[i], lines[j]);
    if (!vp) return '';
    let out = '';
    for (const [a, b] of lines) {
      // extend from the end of the edge that is closer to the vanishing point
      const far = Math.hypot(a[0] - vp[0], a[1] - vp[1]) < Math.hypot(b[0] - vp[0], b[1] - vp[1]) ? a : b;
      const dx = vp[0] - far[0];
      const dy = vp[1] - far[1];
      const len = Math.hypot(dx, dy);
      const reach = Math.min(len * frac, 70);
      out += path([far, [far[0] + (dx / len) * reach, far[1] + (dy / len) * reach]]);
    }
    return out;
  }
}

export interface Cyl {
  c: V3; // world centre
  axis: V3; // world unit axis
  len: number;
  r: number;
}

export class CylGeom {
  a: V3;
  b: V3; // end centres (world)
  u: V3;
  w: V3;
  constructor(public cy: Cyl, public v: View) {
    const ax = norm(cy.axis);
    this.a = sub(cy.c, mul(ax, cy.len / 2));
    this.b = add(cy.c, mul(ax, cy.len / 2));
    [this.u, this.w] = basis(ax);
  }
  /** Which end is nearer the viewer. */
  get nearIsA(): boolean {
    return rot(this.a, this.v)[2] > rot(this.b, this.v)[2];
  }
  ring(end: 'a' | 'b', n = 96) {
    const c = end === 'a' ? this.a : this.b;
    return circle3(c, this.cy.r, this.u, this.w, n).map((p) => {
      const cam = rot(p, this.v);
      return { cam, p: proj(cam, this.v), radial: rot(sub(p, c), this.v) };
    });
  }
  screenCentre(end: 'a' | 'b'): P2 {
    return toScreen(end === 'a' ? this.a : this.b, this.v);
  }
  ringPath(end: 'a' | 'b'): string {
    return path(this.ring(end).map((r) => r.p), true);
  }
  /** The two silhouette side lines (screen space). */
  sides(): [P2, P2][] {
    const ra = this.ring('a');
    const rb = this.ring('b');
    const ca = this.screenCentre('a');
    const cb = this.screenCentre('b');
    const dx = cb[0] - ca[0];
    const dy = cb[1] - ca[1];
    const l = Math.hypot(dx, dy) || 1;
    const px = -dy / l;
    const py = dx / l;
    const best = (pts: { p: P2 }[], sign: number) =>
      pts.reduce((m, q) => (sign * (q.p[0] * px + q.p[1] * py) > sign * (m.p[0] * px + m.p[1] * py) ? q : m)).p;
    return [1, -1].map((s) => [best(ra, s), best(rb, s)] as [P2, P2]);
  }
  /** Ring arc that faces away from the other end (the visible rim of a solid's far end). */
  outerArc(end: 'a' | 'b'): P2[] {
    const ring = this.ring(end);
    const me = this.screenCentre(end);
    const other = this.screenCentre(end === 'a' ? 'b' : 'a');
    const dx = me[0] - other[0];
    const dy = me[1] - other[1];
    const samples = ring.map((r) => ({ p: r.p, ok: (r.p[0] - me[0]) * dx + (r.p[1] - me[1]) * dy >= -0.5 }));
    return arcWhere(samples, (s) => s.ok).map((s) => s.p);
  }
  /** Front and back halves of a ring (front faces the viewer). */
  halves(end: 'a' | 'b') {
    const rs = runs(this.ring(end), (r) => r.radial[2] > 0);
    return {
      front: rs.filter((r) => r.visible).map((r) => path(r.pts.map((q) => q.p))).join(''),
      back: rs.filter((r) => !r.visible).map((r) => path(r.pts.map((q) => q.p))).join(''),
    };
  }
  /** Solid outline: near end full ring + sides + far end's outer arc. */
  solidPath(): { near: string; sides: string; far: string } {
    const nearEnd = this.nearIsA ? 'a' : 'b';
    const farEnd = this.nearIsA ? 'b' : 'a';
    return {
      near: this.ringPath(nearEnd),
      sides: this.sides().map(([p, q]) => path([p, q])).join(''),
      far: path(this.outerArc(farEnd)),
    };
  }
  /** Body outline polygon, for filling. */
  bodyPolygon(): P2[] {
    const nearEnd = this.nearIsA ? 'a' : 'b';
    const farEnd = this.nearIsA ? 'b' : 'a';
    const [s1, s2] = this.sides();
    const nearRing = this.ring(nearEnd).map((r) => r.p);
    const farArc = this.outerArc(farEnd);
    return [...hull([...nearRing, ...farArc, s1[0], s1[1], s2[0], s2[1]])];
  }
}

/** Upright cylinder strips shaded by light (camera space L). Returns polygons with brightness. */
export function cylinderStrips(cy: Cyl, v: View, L: V3, n = 36) {
  const strips: { d: string; v: number; z: number }[] = [];
  const ax = norm(cy.axis);
  const [u, w] = basis(ax);
  const top = add(cy.c, mul(ax, cy.len / 2));
  const bot = sub(cy.c, mul(ax, cy.len / 2));
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * Math.PI * 2;
    const t1 = ((i + 1) / n) * Math.PI * 2;
    const tm = (t0 + t1) / 2;
    const rad = (t: number) => add(mul(u, Math.cos(t)), mul(w, Math.sin(t)));
    const nm = rot(rad(tm), v);
    if (nm[2] <= 0) continue;
    const pts: P2[] = [
      toScreen(add(top, mul(rad(t0), cy.r)), v),
      toScreen(add(top, mul(rad(t1), cy.r)), v),
      toScreen(add(bot, mul(rad(t1), cy.r)), v),
      toScreen(add(bot, mul(rad(t0), cy.r)), v),
    ];
    strips.push({ d: path(pts, true), v: dot(nm, L), z: nm[2] });
  }
  return strips;
}

export function topCap(cy: Cyl, v: View): string {
  const ax = norm(cy.axis);
  const [u, w] = basis(ax);
  const top = add(cy.c, mul(ax, cy.len / 2));
  return path(circle3(top, cy.r, u, w, 72).map((p) => toScreen(p, v)), true);
}

export function shadowFromPoints(worldPts: V3[], v: View, Lc: V3, groundY: number): P2[] {
  // light direction in world space, projected onto the ground plane y = groundY
  const Lw = unrot(Lc, v);
  const out: P2[] = [];
  for (const p of worldPts) {
    const k = (p[1] - groundY) / Lw[1];
    out.push(toScreen(sub(p, mul(Lw, k)), v));
  }
  return out;
}

export function groundPatch(v: View, y: number, half: [number, number], fill = C.ground, step = 0): ReactNode {
  const corners: V3[] = [[-half[0], y, -half[1]], [half[0], y, -half[1]], [half[0], y, half[1]], [-half[0], y, half[1]]];
  const g = [];
  if (step > 0) {
    for (let x = -half[0]; x <= half[0] + 1e-6; x += step) g.push(<path key={`x${x}`} d={path([toScreen([x, y, -half[1]], v), toScreen([x, y, half[1]], v)])} stroke={C.faint} strokeWidth={1} fill="none" />);
    for (let z = -half[1]; z <= half[1] + 1e-6; z += step) g.push(<path key={`z${z}`} d={path([toScreen([-half[0], y, z], v), toScreen([half[0], y, z], v)])} stroke={C.faint} strokeWidth={1} fill="none" />);
  }
  return (
    <g>
      <path d={path(corners.map((p) => toScreen(p, v)), true)} fill={fill} />
      {g}
    </g>
  );
}

export { cross };
export { norm };
