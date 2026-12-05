import type { ReactNode } from 'react';
import type { Stage } from './lessons';
import { C, Label, Line, Marker, SphereGeom } from './kit';
import { add, basis, hull, mul, norm, path, rad, rot, type P2, type V3, type View } from './geom';

/* ------------------------------------------------------------------ unit 7: value */

const VALUES = ['#FFFFFF', '#C2C2C6', '#85858B', '#46464C', '#121214'];
const EDGE = '#C8CBD3';

/** u7-l1: a five-step value scale. */
function valueScale(s: Stage): ReactNode {
  const w = 44;
  const gap = 8;
  const x0 = 34;
  const y0 = 56;
  const h = 64;
  const xs = VALUES.map((_, i) => x0 + i * (w + gap));
  const filled: Record<string, number[]> = { 1: [], 2: [0, 4], 3: [0, 2, 4], 4: [0, 1, 2, 3, 4], example: [0, 1, 2, 3, 4] };
  const key = typeof s === 'number' ? String(s) : s;
  const boxes = VALUES.map((v, i) => (
    <g key={i}>
      <rect x={xs[i]} y={y0} width={w} height={h} rx={6} fill={filled[key].includes(i) ? v : C.paper} stroke={filled[key].includes(i) ? '#8A8E9A' : EDGE} strokeWidth={filled[key].includes(i) ? 1.5 : 2} strokeDasharray={filled[key].includes(i) ? undefined : '5 4'} />
      <Label x={xs[i] + w / 2} y={y0 + h + 18} text={String(i + 1)} />
    </g>
  ));
  const caption: Record<string, string> = { 1: 'five equal boxes', 2: 'fill the two ends first', 3: 'then the middle', 4: 'squint: do the steps look even?' };
  if (s !== 'example') return <g>{boxes}<Label x={160} y={176} text={caption[key]} /></g>;
  return (
    <g>
      {boxes}
      <Marker n={1} x={xs[0] + w / 2} y={26} tx={xs[0] + w / 2} ty={y0 + 4} />
      <Marker n={2} x={xs[4] + w / 2} y={26} tx={xs[4] + w / 2} ty={y0 + 4} />
      <Marker n={3} x={xs[2] + w / 2} y={26} tx={xs[2] + w / 2} ty={y0 + 4} />
      <Marker n={4} x={xs[1] + w + gap / 2 + 18} y={168} tx={xs[1] + w + gap / 2} ty={y0 + h - 4} />
    </g>
  );
}

/** Dots on a staggered grid inside a box. Radius controls how dark the tone reads. */
function Dots({ x, y, w, h, spacing, r }: { x: number; y: number; w: number; h: number; spacing: number; r: number }) {
  const dots: ReactNode[] = [];
  const rows = Math.floor(h / (spacing * 0.5));
  for (let j = 0; j <= rows; j++) {
    const yy = y + (j * spacing) / 2;
    if (yy > y + h) break;
    const off = j % 2 ? spacing / 2 : 0;
    for (let xx = x + off; xx <= x + w; xx += spacing) dots.push(<circle key={`${j}-${xx}`} cx={xx} cy={yy} r={r} fill={C.ink} />);
  }
  return <g>{dots}</g>;
}

function Patch({ x, y, w, h, spacing, r }: { x: number; y: number; w: number; h: number; spacing: number; r: number }) {
  const id = `u7-clip-${x}-${y}`;
  return (
    <g>
      <clipPath id={id}><rect x={x} y={y} width={w} height={h} rx={6} /></clipPath>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={C.paper} />
      <g clipPath={`url(#${id})`}><Dots x={x} y={y} w={w} h={h} spacing={spacing} r={r} /></g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="none" stroke="#8A8E9A" strokeWidth={1.5} />
    </g>
  );
}

/** A strip whose dots grow from left to right. */
function Gradient({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const id = `u7-grad-${x}-${y}`;
  const out: ReactNode[] = [];
  const cols = 24;
  const sp = w / cols;
  const rows = Math.floor(h / (sp * 0.5));
  for (let j = 0; j <= rows; j++) {
    const off = j % 2 ? sp / 2 : 0;
    for (let i = 0; i <= cols; i++) {
      const cx = x + off + i * sp;
      const t = (cx - x) / w;
      out.push(<circle key={`${j}-${i}`} cx={cx} cy={y + (j * sp) / 2} r={0.4 + t * (sp * 0.55)} fill={C.ink} />);
    }
  }
  return (
    <g>
      <clipPath id={id}><rect x={x} y={y} width={w} height={h} rx={6} /></clipPath>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={C.paper} />
      <g clipPath={`url(#${id})`}>{out}</g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="none" stroke="#8A8E9A" strokeWidth={1.5} />
    </g>
  );
}

const PATCHES = [
  { x: 24, spacing: 14, r: 1.5, name: 'light' },
  { x: 122, spacing: 10, r: 2.6, name: 'mid' },
  { x: 220, spacing: 7, r: 2.9, name: 'dark' },
];

/** u7-l2: tone density. */
function toneDensity(s: Stage): ReactNode {
  const py = 30;
  const ph = 76;
  const pw = 76;
  const count: Record<string, number> = { 1: 1, 2: 2, 3: 3, 4: 3, example: 3 };
  const key = typeof s === 'number' ? String(s) : s;
  const patches = PATCHES.slice(0, count[key]).map((p) => (
    <g key={p.name}>
      <Patch x={p.x} y={py} w={pw} h={ph} spacing={p.spacing} r={p.r} />
      <Label x={p.x + pw / 2} y={py + ph + 18} text={p.name} />
    </g>
  ));
  const strip = <Gradient x={24} y={146} w={272} h={30} />;
  if (s === 1 || s === 2 || s === 3) return <g>{patches}</g>;
  if (s === 4) return <g>{patches}{strip}<Label x={160} y={192} text="dot size changes a little at a time" /></g>;
  return (
    <g>
      {patches}{strip}
      <Marker n={1} x={62} y={14} tx={62} ty={py + 10} />
      <Marker n={2} x={258} y={14} tx={250} ty={py + 30} />
      <Marker n={3} x={160} y={14} tx={150} ty={py + 24} />
      <Marker n={4} x={304} y={130} tx={282} ty={160} />
    </g>
  );
}

/* ---- three-value thumbnail */

const T = { light: '#F2F2F4', mid: '#9C9CA3', dark: '#2E2E34' };

function Thumb({ x, y, k, mode, blur }: { x: number; y: number; k: number; mode: 'photo' | 'outline' | 'values'; blur?: boolean }) {
  const v = mode === 'values';
  const stroke = mode === 'outline' ? C.ink : 'none';
  const fill = (c: string) => (v ? c : C.paper);
  const id = `u7-blur-${x}-${y}`;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {blur && <filter id={id}><feGaussianBlur stdDeviation="3.4" /></filter>}
      <g filter={blur ? `url(#${id})` : undefined}>
        <rect x={0} y={0} width={240} height={140} fill={fill(T.mid)} stroke={stroke} strokeWidth={2.4} />
        <path d="M0 104L240 96V140H0Z" fill={fill(T.dark)} stroke={stroke} strokeWidth={2.4} strokeLinejoin="round" />
        <rect x={158} y={26} width={52} height={86} fill={fill(T.dark)} stroke={stroke} strokeWidth={2.4} />
        <ellipse cx={104} cy={112} rx={44} ry={9} fill={fill(T.dark)} stroke={stroke} strokeWidth={2.4} />
        <circle cx={92} cy={76} r={34} fill={fill(T.light)} stroke={stroke} strokeWidth={2.4} />
      </g>
    </g>
  );
}

/** u7-l3: reduce a scene to three values. */
function threeValues(s: Stage): ReactNode {
  const w = 240;
  const k = 1;
  const x = (320 - w) / 2;
  if (s === 1) {
    return (
      <g>
        <Thumb x={x} y={20} k={k} mode="values" />
        <rect x={x + 56} y={38} width={72} height={72} fill="none" stroke={C.hint} strokeWidth={2.4} strokeDasharray="6 5" rx={6} />
        <rect x={x + 154} y={22} width={60} height={94} fill="none" stroke={C.hint} strokeWidth={2.4} strokeDasharray="6 5" rx={6} />
        <Label x={160} y={184} text="find the lightest and darkest big shapes" />
      </g>
    );
  }
  if (s === 2) return <g><Thumb x={x} y={20} k={k} mode="outline" /><Label x={160} y={184} text="draw the big shapes, ignore detail" /></g>;
  if (s === 3) return <g><Thumb x={x} y={20} k={k} mode="values" /><Label x={160} y={184} text="light, mid and dark only" /></g>;
  if (s === 4) {
    return (
      <g>
        <Thumb x={12} y={34} k={0.62} mode="values" />
        <Thumb x={166} y={34} k={0.62} mode="values" blur />
        <Label x={87} y={150} text="as drawn" />
        <Label x={241} y={150} text="squinting" />
        <Label x={160} y={184} text="does it still read?" />
      </g>
    );
  }
  return (
    <g>
      <Thumb x={x} y={30} k={k} mode="values" />
      <Marker n={1} x={42} y={26} tx={x + 78} ty={30 + 62} />
      <Marker n={2} x={278} y={26} tx={x + 196} ty={30 + 52} />
      <Marker n={3} x={42} y={168} tx={x + 30} ty={30 + 44} />
      <Marker n={4} x={150} y={176} tx={x + 106} ty={30 + 112} />
    </g>
  );
}

/* ---- shading with tone */

const VIEW: View = { yaw: 0, pitch: rad(22), D: null, s: 54, cx: 140, cy: 88 };
const L: V3 = norm([-0.62, 0.7, 0.4]);

function ToneDefs() {
  return (
    <defs>
      <pattern id="u7-tone-mid" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="4" cy="4" r="1.9" fill={C.ink} />
      </pattern>
      <pattern id="u7-tone-dark" width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="2.75" cy="2.75" r="2.3" fill={C.ink} />
      </pattern>
    </defs>
  );
}

function ToneSphere({ mid, dark, cast, arrow }: { mid?: boolean; dark?: boolean; cast?: boolean; arrow?: boolean }) {
  const v = VIEW;
  const sg = new SphereGeom([0, 0, 0], 1, v);
  const c = sg.center;
  const R = sg.radius;
  const Ng = rot([0, 1, 0], v);
  const G = add([0, 0, 0], mul(Ng, -1));
  const ground = path(hull(sg.castPoints(L, Ng, G)), true);
  const ux = L[0] / Math.hypot(L[0], L[1]);
  const uy = -L[1] / Math.hypot(L[0], L[1]);
  const a: P2 = [c[0] + ux * (R + 46), c[1] + uy * (R + 46)];
  const b: P2 = [c[0] + ux * (R + 10), c[1] + uy * (R + 10)];
  return (
    <g>
      <ToneDefs />
      {cast && <path d={ground} fill="url(#u7-tone-dark)" />}
      <circle cx={c[0]} cy={c[1]} r={R} fill={C.paper} />
      {mid && <path d={sg.shadowSide(L, 0.05)} fill="url(#u7-tone-mid)" />}
      {dark && <path d={sg.band(L, -0.32, 0)} fill="url(#u7-tone-dark)" />}
      <circle cx={c[0]} cy={c[1]} r={R} fill="none" stroke={C.ink} strokeWidth={3} />
      {arrow && <><Line d={path([a, b])} color={C.hint} w={3.2} arrow /><Label x={a[0] - 8} y={a[1] + 4} text="light" anchor="end" color={C.hint} size={12} /></>}
    </g>
  );
}

/** Screen position of the visible point on the unit sphere where n . L = d. */
function at(sg: SphereGeom, d: number): P2 {
  const [a, b] = basis(L);
  const rho = Math.sqrt(1 - d * d);
  const t = Math.atan2(b[2], a[2]);
  const n = add(mul(L, d), add(mul(a, rho * Math.cos(t)), mul(b, rho * Math.sin(t))));
  return sg.at(n);
}

/** u7-l4: shading with tone. */
function shadingWithTone(s: Stage): ReactNode {
  if (s === 1) return <g><ToneSphere arrow /><Label x={160} y={190} text="find the light direction" /></g>;
  if (s === 2) return <g><ToneSphere arrow /><Label x={160} y={190} text="the lit side stays clear paper" /></g>;
  if (s === 3) return <g><ToneSphere mid /><Label x={160} y={190} text="mid tone over the shadow side" /></g>;
  if (s === 4) return <g><ToneSphere mid dark cast /><Label x={160} y={190} text="dark tone in the core and the cast shadow" /></g>;
  const sg = new SphereGeom([0, 0, 0], 1, VIEW);
  const lit = at(sg, 0.9);
  const shade = at(sg, -0.65);
  const core = at(sg, -0.17);
  const cp = sg.castPoints(L, rot([0, 1, 0], VIEW), add([0, 0, 0], mul(rot([0, 1, 0], VIEW), -1)));
  const cast: P2 = [cp.reduce((t, p) => t + p[0], 0) / cp.length + 10, cp.reduce((t, p) => t + p[1], 0) / cp.length];
  return (
    <g>
      <ToneSphere mid dark cast />
      <Marker n={1} x={46} y={30} tx={lit[0]} ty={lit[1]} />
      <Marker n={2} x={254} y={44} tx={shade[0]} ty={shade[1]} />
      <Marker n={3} x={250} y={118} tx={core[0]} ty={core[1]} />
      <Marker n={4} x={284} y={168} tx={cast[0]} ty={cast[1]} />
    </g>
  );
}

export const UNIT7_SCENES: Record<string, (s: Stage) => ReactNode> = {
  'u7-l1': valueScale,
  'u7-l2': toneDensity,
  'u7-l3': threeValues,
  'u7-l4': shadingWithTone,
};
