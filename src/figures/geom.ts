export type V3 = [number, number, number];
export type P2 = [number, number];

/** A camera: yaw then pitch, optional perspective (D = eye distance, null = orthographic), scale and screen centre. */
export interface View {
  yaw: number;
  pitch: number;
  D: number | null;
  s: number;
  cx: number;
  cy: number;
}

export const rad = (d: number) => (d * Math.PI) / 180;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Rotate a world-space direction or point into camera space (x right, y up, z toward the viewer). */
export function rot(p: V3, v: View): V3 {
  const cy = Math.cos(v.yaw);
  const sy = Math.sin(v.yaw);
  const x1 = p[0] * cy + p[2] * sy;
  const z1 = -p[0] * sy + p[2] * cy;
  const cp = Math.cos(v.pitch);
  const sp = Math.sin(v.pitch);
  return [x1, p[1] * cp - z1 * sp, p[1] * sp + z1 * cp];
}

/** Inverse of `rot` for directions. */
export function unrot(p: V3, v: View): V3 {
  const cp = Math.cos(v.pitch);
  const sp = Math.sin(v.pitch);
  const y1 = p[1] * cp + p[2] * sp;
  const z1 = -p[1] * sp + p[2] * cp;
  const cy = Math.cos(v.yaw);
  const sy = Math.sin(v.yaw);
  return [p[0] * cy - z1 * sy, y1, p[0] * sy + z1 * cy];
}

/** Camera-space point to screen. */
export function proj(c: V3, v: View): P2 {
  const k = v.D ? v.D / (v.D - c[2]) : 1;
  return [v.cx + v.s * c[0] * k, v.cy - v.s * c[1] * k];
}

export const toScreen = (p: V3, v: View): P2 => proj(rot(p, v), v);

/** Two unit vectors perpendicular to n and to each other. */
export function basis(n: V3): [V3, V3] {
  const up: V3 = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const a = norm(cross(n, up));
  const b = cross(n, a);
  return [a, b];
}

export const path = (pts: P2[], close = false) =>
  pts.length ? `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}${close ? 'Z' : ''}` : '';

/** Split samples into runs where `visible` holds, so hidden stretches can be drawn dashed. */
export function runs<T>(pts: T[], visible: (p: T) => boolean): { visible: boolean; pts: T[] }[] {
  const out: { visible: boolean; pts: T[] }[] = [];
  for (const p of pts) {
    const vis = visible(p);
    const last = out[out.length - 1];
    if (last && last.visible === vis) last.pts.push(p);
    else {
      if (last) last.pts.push(p); // share the joint so the line is unbroken
      out.push({ visible: vis, pts: [p] });
    }
  }
  return out;
}

/** Convex hull (monotone chain). */
export function hull(points: P2[]): P2[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up: P2[] = [];
  for (const q of [...p].reverse()) {
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

/** Closed circle of 3D points: centre, radius, in the plane spanned by unit vectors u and w. */
export function circle3(c: V3, r: number, u: V3, w: V3, n = 72): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    out.push(add(c, add(mul(u, r * Math.cos(t)), mul(w, r * Math.sin(t)))));
  }
  return out;
}

/** Projected ellipse proportions (minor / major) of a polyline, from its bounding spread along principal axes. */
export function ellipseRatio(pts: P2[]): number {
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const p of pts) {
    sxx += (p[0] - mx) ** 2;
    syy += (p[1] - my) ** 2;
    sxy += (p[0] - mx) * (p[1] - my);
  }
  const tr = sxx + syy;
  const det = sxx * syy - sxy * sxy;
  const disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const l1 = tr / 2 + disc;
  const l2 = tr / 2 - disc;
  return Math.sqrt(Math.max(0, l2) / l1);
}
