import type { ReactNode } from 'react';
import { add, mul, norm, path, proj, rad, rot, toScreen, unrot, hull, type P2, type V3, type View } from './geom';
import {
  BoxGeom, C, CylGeom, Defs, Dot, Ellipse2, H, Label, Line, Marker, SphereGeom, W,
  cylinderStrips, groundPatch, shadowFromPoints, smooth, topCap, wobble,
  type Box, type Cyl,
} from './kit';
import { UNIT4_SCENES } from './unit4';
import { UNIT5_SCENES } from './unit5';
import { UNIT6_SCENES } from './unit6';
import { UNIT7_SCENES } from './unit7';
import { UNIT8_SCENES } from './unit8';

export type Stage = 1 | 2 | 3 | 4 | 'example';

/* ------------------------------------------------------------------ tones */

type Mode = 'outline' | 'flat' | 'full';
const toneOf = (v: number, mode: Mode): string => {
  if (mode === 'outline') return C.paper;
  if (v >= 0.45) return C.paper;
  if (v >= 0) return mode === 'full' ? C.halftone : C.paper;
  return mode === 'full' ? (v > -0.3 ? C.core : C.flat) : C.flat;
};

const LIGHT: V3 = norm([-0.55, 0.62, 0.56]);

/* ------------------------------------------------------------------ sphere */

interface SphereOpts {
  view: View;
  centre?: V3;
  r?: number;
  L?: V3;
  ground?: boolean;
  cast?: boolean;
  occlusion?: boolean;
  halftone?: boolean;
  flat?: boolean;
  core?: boolean;
  reflect?: boolean;
  terminator?: boolean;
  arrow?: boolean;
  contours?: { N: V3; l: number; w?: number; color?: string }[];
  ink?: boolean;
}

function Sphere(o: SphereOpts) {
  const r = o.r ?? 1;
  const L = o.L ?? LIGHT;
  const Cc = rot(o.centre ?? [0, 0, 0], o.view);
  const sg = new SphereGeom(Cc, r, o.view);
  const Ng = rot([0, 1, 0], o.view);
  const G = add(Cc, mul(Ng, -r));
  const ctr = sg.center;
  const R = sg.radius;
  const out: ReactNode[] = [];
  if (o.ground) out.push(<g key="g">{groundPatch(o.view, (o.centre?.[1] ?? 0) - r, [1.9, 1.5], C.ground)}</g>);
  if (o.cast) out.push(<path key="c" d={`${hullPath(sg.castPoints(L, Ng, G))}`} fill={C.cast} />);
  if (o.occlusion) out.push(<path key="o" d={hullPath(sg.castPoints(L, Ng, G, 0.34))} fill={C.dark} opacity={0.9} />);
  out.push(<circle key="s" cx={ctr[0]} cy={ctr[1]} r={R} fill={C.paper} />);
  if (o.halftone) out.push(<path key="h" d={sg.band(L, 0, 0.42)} fill={C.halftone} />);
  if (o.flat) out.push(<path key="f" d={sg.shadowSide(L, 0)} fill={C.flat} />);
  if (o.core) out.push(<path key="k" d={sg.band(L, -0.32, 0)} fill={C.core} />);
  if (o.reflect) out.push(<path key="r" d={sg.rim(L, -0.15, 0.78)} fill={C.reflect} />);
  for (const [i, c] of (o.contours ?? []).entries()) {
    const p = sg.contour(c.N, c.l);
    out.push(<Line key={`ct${i}`} d={p.solid} w={c.w ?? 2.4} color={c.color ?? C.ink} />);
    out.push(<Line key={`cd${i}`} d={p.dashed} w={(c.w ?? 2.4) * 0.75} color={c.color ?? C.ink} dash="3 4" op={0.55} />);
  }
  if (o.terminator) {
    const p = sg.contour(L, 0);
    out.push(<Line key="t" d={p.solid} w={2.4} color={C.guide} dash="6 5" />);
  }
  if (o.ink !== false) out.push(<circle key="i" cx={ctr[0]} cy={ctr[1]} r={R} fill="none" stroke={C.ink} strokeWidth={3} />);
  if (o.arrow) {
    const dx = L[0];
    const dy = -L[1];
    const n = Math.hypot(dx, dy);
    const ux = dx / n;
    const uy = dy / n;
    const a: P2 = [ctr[0] + ux * (R + 62), ctr[1] + uy * (R + 62)];
    const b: P2 = [ctr[0] + ux * (R + 12), ctr[1] + uy * (R + 12)];
    out.push(<Line key="a" d={path([a, b])} color={C.hint} w={3.2} arrow />);
    out.push(<Label key="al" x={a[0] + (ux < 0 ? 2 : -2)} y={a[1] + (uy < 0 ? -8 : 14)} text="light" color={C.hint} anchor={ux < 0 ? 'start' : 'end'} size={12} />);
  }
  return <g>{out}</g>;
}

const hullPath = (pts: P2[]) => path(hull(pts), true);

const SPHERE_VIEW: View = { yaw: 0, pitch: rad(22), D: null, s: 56, cx: 160, cy: 96 };
const sphereView = (o: Partial<View> = {}): View => ({ ...SPHERE_VIEW, ...o });
const UP = (v: View): V3 => rot([0, 1, 0], v);

function sphereAnchor(v: View, n: V3, r = 1): P2 {
  return proj(add(rot([0, 0, 0], v), mul(n, r)), v);
}

/* ------------------------------------------------------------------ unit 1 */

const A1: P2 = [52, 140];
const B1: P2 = [268, 62];

function Ghost({ a, b, n = 3 }: { a: P2; b: P2; n?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const o = -9 - i * 7;
        return <Line key={i} d={path([[a[0], a[1] + o], [b[0], b[1] + o]])} color={C.guide} w={2.4} dash="7 6" op={1 - i * 0.28} arrow={i === 0} />;
      })}
    </g>
  );
}

function ghostedLines(s: Stage) {
  if (s === 1) return <><Dot x={A1[0]} y={A1[1]} ring /><Dot x={B1[0]} y={B1[1]} ring /><Label x={A1[0]} y={A1[1] + 26} text="start" /><Label x={B1[0]} y={B1[1] - 16} text="end" /></>;
  if (s === 2) return <><Ghost a={A1} b={B1} /><Dot x={A1[0]} y={A1[1]} ring /><Dot x={B1[0]} y={B1[1]} ring /><Label x={160} y={188} text="rehearse above the page, no touching" color={C.guide} /></>;
  if (s === 3) return <><Line d={path([A1, B1])} w={3.6} /><Dot x={A1[0]} y={A1[1]} ring /><Dot x={B1[0]} y={B1[1]} ring /><Label x={160} y={188} text="one smooth stroke, shoulder moving" /></>;
  if (s === 4) {
    const o: P2 = [40, 168];
    const ends: P2[] = [[290, 168], [286, 120], [270, 70], [226, 30], [150, 22], [86, 40]];
    return <>{ends.map((e, i) => <g key={i}><Line d={path([o, e])} w={3} /><Dot x={e[0]} y={e[1]} r={3.5} /></g>)}<Dot x={o[0]} y={o[1]} r={5} ring /><Label x={160} y={192} text="change the angle each time" /></>;
  }
  const g1: P2 = [26, 140], g2: P2 = [138, 64];
  const w1: P2 = [184, 140], w2: P2 = [296, 64];
  return (
    <>
      <Line d={path([g1, g2])} w={3.4} /><Dot x={g1[0]} y={g1[1]} /><Dot x={g2[0]} y={g2[1]} />
      <Line d={path(wobble(w1, w2, 4.5, 16))} w={3.4} /><Dot x={w1[0]} y={w1[1]} /><Dot x={w2[0]} y={w2[1]} />
      <Marker n={1} x={58} y={96} tx={82} ty={102} /><Marker n={2} x={150} y={118} tx={g2[0]} ty={g2[1]} />
      <Marker n={3} x={236} y={118} tx={240} ty={82} />
      <Label x={82} y={176} text="good" /><Label x={240} y={176} text="shaky" />
    </>
  );
}

const C1: P2 = [46, 140], C2: P2 = [160, 56], C3: P2 = [274, 124];

function ghostedCurves(s: Stage) {
  const dots = <><Dot x={C1[0]} y={C1[1]} ring /><Dot x={C2[0]} y={C2[1]} ring /><Dot x={C3[0]} y={C3[1]} ring /></>;
  const curve = (o = 0): string => smooth([[C1[0], C1[1] + o], [C2[0], C2[1] + o], [C3[0], C3[1] + o]]);
  if (s === 1) return <>{dots}<Label x={160} y={188} text="three dots suggest a gentle curve" /></>;
  if (s === 2) return <>{[0, 1, 2].map((i) => <Line key={i} d={curve(-10 - i * 7)} color={C.guide} w={2.4} dash="7 6" op={1 - i * 0.28} arrow={i === 0} />)}{dots}<Label x={160} y={188} text="rehearse through all three dots" color={C.guide} /></>;
  if (s === 3) return <><Line d={curve()} w={3.6} />{dots}<Label x={160} y={188} text="one stroke, keep moving through the curve" /></>;
  if (s === 4) {
    const rows = [[150, 40], [150, 78], [150, 118]].map(([_, y]) => y);
    return (
      <>
        <Line d={smooth([[30, 70], [160, 28], [290, 70]])} w={3} />
        <Line d={smooth([[30, 108], [160, 70], [290, 108]])} w={3} />
        <Line d={smooth([[30, 150], [90, 110], [200, 190], [290, 140]])} w={3} />
        {rows.length ? null : null}
        <Label x={160} y={196} text="tighter and looser" />
      </>
    );
  }
  const k = path([[26, 130], [82, 60], [138, 130]]);
  return (
    <>
      <Line d={smooth([[24, 132], [80, 62], [136, 132]])} w={3.4} />
      <Line d={k} w={3.4} />
      <Line d={smooth([[184, 132], [240, 62], [296, 132]])} w={3.4} />
      <Marker n={1} x={52} y={44} tx={80} ty={64} /><Marker n={2} x={110} y={176} tx={80} ty={134} />
      <Marker n={3} x={248} y={176} tx={240} ty={64} />
      <Label x={80} y={192} text="" />
    </>
  );
}

function ellipses(s: Stage) {
  const cx = 160, cy = 100;
  if (s === 1) return <><Ellipse2 cx={cx} cy={cy} rx={104} ry={46} rotate={-10} color={C.guide} dash="7 6" /><Ellipse2 cx={cx} cy={cy} rx={100} ry={43} rotate={-10} color={C.guide} dash="7 6" op={0.55} /><Line d="M246 66 q12 10 6 28" color={C.guide} w={2.4} arrow /><Label x={160} y={188} text="ghost it a few times above the page" color={C.guide} /></>;
  if (s === 2) return <><Ellipse2 cx={cx} cy={cy} rx={104} ry={46} rotate={-10} w={3.4} /><Ellipse2 cx={cx + 1} cy={cy - 1} rx={103} ry={45.5} rotate={-9} w={3.4} op={0.85} /><Line d="M246 66 q12 10 6 28" w={2.6} arrow color={C.core} /><Label x={160} y={188} text="two or three passes, then lift" /></>;
  if (s === 3) return <><Ellipse2 cx={cx} cy={cy} rx={104} ry={46} rotate={-10} w={3.4} /><Line d="M246 82 C 258 88 268 84 282 66" w={3.4} /><Line d="M226 112 C 240 120 258 124 272 142" color={C.guide} w={2.2} dash="5 5" arrow /><Label x={160} y={188} text="lift off cleanly, away from the shape" /></>;
  if (s === 4) {
    return (
      <>
        <Ellipse2 cx={86} cy={52} rx={58} ry={14} rotate={-6} w={3} />
        <Ellipse2 cx={238} cy={52} rx={52} ry={30} rotate={12} w={3} />
        <Ellipse2 cx={84} cy={140} rx={40} ry={40} w={3} />
        <Ellipse2 cx={232} cy={142} rx={66} ry={22} rotate={-18} w={3} />
        <Label x={160} y={196} text="vary the width and the size" />
      </>
    );
  }
  return (
    <>
      <Ellipse2 cx={80} cy={96} rx={58} ry={34} rotate={-14} w={3.2} />
      <Line d="M28 114 L132 78" color={C.guide} w={1.6} dash="4 4" /><Line d="M66 70 L94 122" color={C.guide} w={1.6} dash="4 4" />
      <path d="M180 100 C186 64 244 54 290 74 C 304 90 296 128 252 132 C 214 134 182 126 180 100Z" fill="none" stroke={C.ink} strokeWidth={3.2} strokeLinejoin="round" />
      <Marker n={1} x={30} y={46} tx={52} ty={82} /><Marker n={2} x={134} y={150} tx={118} ty={86} />
      <Marker n={3} x={290} y={160} tx={292} ty={102} />
      <Label x={80} y={176} text="even" /><Label x={240} y={176} text="egg-shaped" />
    </>
  );
}

function ellipsesOnForm(s: Stage) {
  const v = sphereView();
  const up = UP(v);
  const rings = [-0.5, 0, 0.5].map((l) => ({ N: up, l, w: 2.2 }));
  if (s === 1) return <Sphere view={v} halftone flat core reflect />;
  if (s === 2) return <><Sphere view={v} /><Dot x={160} y={96} r={3} color={C.guide} /></>;
  if (s === 3) return <Sphere view={v} contours={rings} />;
  if (s === 4) {
    const v2 = sphereView({ pitch: rad(58) });
    return <Sphere view={v2} contours={[-0.5, 0, 0.5].map((l) => ({ N: UP(v2), l, w: 2.2 }))} />;
  }
  const rx = 40;
  return (
    <>
      {[[58, rx], [160, 22], [262, 6]].map(([x, ry], i) => (
        <g key={i}><Ellipse2 cx={x} cy={92} rx={rx} ry={ry} w={3.2} /><Label x={x} y={160} text={['facing you', 'tilted', 'edge-on'][i]} /></g>
      ))}
      <Marker n={1} x={58} y={32} tx={58} ty={54} /><Marker n={2} x={160} y={32} tx={160} ty={68} /><Marker n={3} x={262} y={32} tx={262} ty={86} />
    </>
  );
}

/* ------------------------------------------------------------------ boxes */

const BOX_VIEW: View = { yaw: rad(-32), pitch: rad(24), D: 7, s: 54, cx: 160, cy: 104 };
const BOX: Box = { c: [0, 0, 0], size: [1.7, 1.15, 1.25] };

function frontCorner(b: BoxGeom): number {
  let best = 0;
  b.cam.forEach((p, i) => {
    if (p[2] > b.cam[best][2]) best = i;
  });
  return best;
}

function BoxLines({ b, faces = true, edges = 'visible', weight = 3.2, faint = false }: { b: BoxGeom; faces?: boolean; edges?: 'visible' | 'all'; weight?: number; faint?: boolean }) {
  const tones = [C.paper, C.paper, C.halftone, C.flat, C.paper, C.flat];
  return (
    <g>
      {faces && [0, 1, 2, 3, 4, 5].map((i) => b.faceVisible[i] ? <path key={i} d={b.facePath(i)} fill={[0, 2, 3, 4].includes(i) ? tones[i] : C.paper} /> : null)}
      {edges === 'all' && b.hiddenEdges().map((e, i) => <Line key={`h${i}`} d={b.edgePath(e)} w={2} dash="4 5" color={C.core} />)}
      {b.visibleEdges().map((e, i) => <Line key={i} d={b.edgePath(e)} w={weight} color={faint ? C.faint : C.ink} />)}
    </g>
  );
}

function boxes(s: Stage) {
  const b = new BoxGeom(BOX, BOX_VIEW);
  if (s === 1) return <BoxLines b={b} />;
  const fc = frontCorner(b);
  if (s === 2) {
    const mine = b.visibleEdges().filter((e) => e.includes(fc));
    return <g><BoxLines b={b} faces={false} faint weight={2} />{mine.map((e, i) => <Line key={i} d={b.edgePath(e)} w={4} />)}<Dot x={b.screen[fc][0]} y={b.screen[fc][1]} r={5.5} color={C.guide} ring /></g>;
  }
  const conv = <g>{[0, 1].map((g) => <Line key={g} d={b.convergence(g, 0.28)} color={C.guide} w={1.8} dash="5 5" />)}</g>;
  if (s === 3) return <g>{conv}<BoxLines b={b} faces={false} /></g>;
  if (s === 4) return <g>{conv}<BoxLines b={b} faces={false} edges="all" /></g>;
  const hid = b.hiddenEdges()[0];
  const hm = hid ? [(b.screen[hid[0]][0] + b.screen[hid[1]][0]) / 2, (b.screen[hid[0]][1] + b.screen[hid[1]][1]) / 2] : [160, 100];
  return (
    <g>
      {conv}<BoxLines b={b} faces={false} edges="all" />
      <Dot x={b.screen[fc][0]} y={b.screen[fc][1]} r={5} color={C.guide} ring />
      <Marker n={1} x={284} y={42} tx={250} ty={72} /><Marker n={2} x={b.screen[fc][0] + 46} y={b.screen[fc][1] + 34} tx={b.screen[fc][0]} ty={b.screen[fc][1]} />
      <Marker n={3} x={hm[0] - 10} y={hm[1] - 40} tx={hm[0]} ty={hm[1]} />
    </g>
  );
}

const TURN_VIEW: View = { yaw: 0, pitch: rad(20), D: 7, s: 52, cx: 160, cy: 104 };

function rotatedBoxes(s: Stage) {
  const mk = (turn: number, x = 0, sc = 1): BoxGeom => new BoxGeom({ c: [x, 0, 0], size: [1.5 * sc, 1 * sc, 1.1 * sc], turn: rad(turn) }, { ...TURN_VIEW, s: TURN_VIEW.s * (sc === 1 ? 1 : 0.8) });
  if (s === 1) return <BoxLines b={mk(20)} />;
  if (s === 2) { const b = mk(20); return <g><BoxLines b={b} />{b.visibleEdges().slice(0, 3).map((e, i) => <Dot key={i} x={b.screen[e[0]][0]} y={b.screen[e[0]][1]} r={4} color={C.guide} />)}<Label x={160} y={190} text="check every edge against the window" /></g>; }
  if (s === 3) return <BoxLines b={mk(48)} />;
  if (s === 4) {
    const v = { ...TURN_VIEW, s: 40 };
    const b1 = new BoxGeom({ c: [-1.15, 0, 0], size: [1.5, 1, 1.1], turn: rad(20) }, v);
    const b2 = new BoxGeom({ c: [1.15, 0, 0], size: [1.5, 1, 1.1], turn: rad(48) }, v);
    return <><BoxLines b={b1} /><BoxLines b={b2} /></>;
  }
  const v = { ...TURN_VIEW, s: 33 };
  const turns = [10, 40, 70];
  const bs = turns.map((t, i) => new BoxGeom({ c: [(i - 1) * 1.85, 0, 0], size: [1.5, 1, 1.1], turn: rad(t) }, v));
  const e0 = bs[1].visibleEdges()[0];
  return (
    <>
      {bs.map((b, i) => <g key={i}><BoxLines b={b} /><Label x={b.screen[0][0] + 14} y={168} text={`${turns[i]}°`} /></g>)}
      <Marker n={1} x={58} y={30} tx={bs[0].screen[frontCorner(bs[0])][0]} ty={bs[0].screen[frontCorner(bs[0])][1]} />
      <Marker n={2} x={160} y={30} tx={bs[1].screen[frontCorner(bs[1])][0]} ty={bs[1].screen[frontCorner(bs[1])][1]} />
      <Marker n={3} x={262} y={30} tx={bs[2].screen[frontCorner(bs[2])][0]} ty={bs[2].screen[frontCorner(bs[2])][1]} />
      {e0 ? null : null}
    </>
  );
}

/* ------------------------------------------------------------------ spheres */

function spheresAndContours(s: Stage) {
  const v = sphereView({ s: 66, cy: 100 });
  const horizontal = { N: UP(v), l: 0 };
  const vertical = { N: [1, 0, 0] as V3, l: 0 };
  if (s === 1) return <Sphere view={v} />;
  if (s === 2) return <Sphere view={v} contours={[horizontal]} />;
  if (s === 3) return <Sphere view={v} contours={[horizontal, vertical]} />;
  if (s === 4) {
    const N1 = norm([0.55, 0.75, 0.35]);
    const N2 = norm([-0.75, 0.3, 0.55]);
    return <Sphere view={v} contours={[{ N: N1, l: 0 }, { N: N2, l: 0 }]} />;
  }
  const c = proj([0, 0, 0], v);
  return (
    <>
      <Sphere view={v} contours={[horizontal, vertical]} />
      <Marker n={1} x={c[0] - 104} y={c[1] - 56} tx={c[0] - 54} ty={c[1] - 36} />
      <Marker n={2} x={c[0] + 104} y={c[1] + 52} tx={c[0] + 56} ty={c[1] + 20} />
      <Marker n={3} x={c[0] + 104} y={c[1] - 56} tx={c[0] + 2} ty={c[1] + 24} />
    </>
  );
}

/* ------------------------------------------------------------------ cylinders */

const CYL_VIEW: View = { yaw: rad(-38), pitch: rad(26), D: 9, s: 62, cx: 160, cy: 100 };
const CYL: Cyl = { c: [0, 0, 0], axis: [1, 0, 0], len: 2.3, r: 0.62 };

function cylinders(s: Stage) {
  const g = new CylGeom(CYL, CYL_VIEW);
  const near = g.nearIsA ? 'a' : 'b';
  const far = g.nearIsA ? 'b' : 'a';
  const nearRing = <path d={g.ringPath(near)} fill="none" stroke={C.ink} strokeWidth={3.2} />;
  const sides = g.sides().map(([p, q], i) => <Line key={i} d={path([p, q])} w={3.2} />);
  const fh = g.halves(far);
  const farRing = <><Line d={fh.front} w={3.2} /><Line d={fh.back} w={2.2} dash="4 5" color={C.core} /></>;
  const fc = g.screenCentre(far);
  const nc = g.screenCentre(near);
  if (s === 1) return <>{nearRing}<Dot x={nc[0]} y={nc[1]} r={3.5} color={C.guide} /></>;
  if (s === 2) return <>{nearRing}{sides}<Dot x={fc[0]} y={fc[1]} r={4} color={C.guide} ring /></>;
  if (s === 3) return <>{nearRing}{sides}{farRing}</>;
  if (s === 4) {
    const g2 = new CylGeom({ c: [0, 0, 0], axis: norm([0.35, 1, 0.25]), len: 2.0, r: 0.5 }, { ...CYL_VIEW, yaw: rad(-20), pitch: rad(30) });
    const n2 = g2.nearIsA ? 'a' : 'b';
    const f2 = g2.nearIsA ? 'b' : 'a';
    const h2 = g2.halves(f2);
    return <><path d={g2.ringPath(n2)} fill="none" stroke={C.ink} strokeWidth={3.2} />{g2.sides().map(([p, q], i) => <Line key={i} d={path([p, q])} w={3.2} />)}<Line d={h2.front} w={3.2} /><Line d={h2.back} w={2.2} dash="4 5" color={C.core} /></>;
  }
  return (
    <>
      {nearRing}{sides}{farRing}
      <Marker n={1} x={nc[0] - 58} y={nc[1] - 60} tx={nc[0] - 20} ty={nc[1] - 18} />
      <Marker n={2} x={fc[0] + 34} y={fc[1] - 62} tx={fc[0] + 6} ty={fc[1] - 20} />
      <Marker n={3} x={(nc[0] + fc[0]) / 2} y={H - 18} tx={(nc[0] + fc[0]) / 2} ty={(nc[1] + fc[1]) / 2 + 36} />
    </>
  );
}

/* ------------------------------------------------------------------ combined forms (lessons 9 and 13) */

const ROBOT_VIEW: View = { yaw: rad(-24), pitch: rad(18), D: 9, s: 44, cx: 160, cy: 96 };

interface Part {
  id: string;
  z: number;
  draw: (style: { ghost: boolean }) => ReactNode;
}

function robotParts(v: View): Part[] {
  const mkBox = (id: string, c: V3, size: V3): Part => {
    const b = new BoxGeom({ c, size }, v);
    return { id, z: rot(c, v)[2], draw: ({ ghost }) => <g key={id} opacity={ghost ? 0.4 : 1}><BoxLines b={b} faces={false} weight={ghost ? 2 : 3.2} faint={ghost} /></g> };
  };
  const mkSphere = (id: string, c: V3, r: number): Part => {
    const sg = new SphereGeom(rot(c, v), r, v);
    const ctr = sg.center;
    return {
      id, z: rot(c, v)[2] + 0.3,
      draw: ({ ghost }) => <g key={id} opacity={ghost ? 0.4 : 1}><circle cx={ctr[0]} cy={ctr[1]} r={sg.radius} fill={C.paper} stroke={ghost ? C.faint : C.ink} strokeWidth={ghost ? 2 : 3.2} /></g>,
    };
  };
  const mkCyl = (id: string, cy: Cyl): Part => {
    const g = new CylGeom(cy, v);
    const sp = g.solidPath();
    return {
      id, z: rot(cy.c, v)[2],
      draw: ({ ghost }) => (
        <g key={id} opacity={ghost ? 0.4 : 1}>
          <path d={path(g.bodyPolygon(), true)} fill={C.paper} />
          <path d={sp.sides} fill="none" stroke={ghost ? C.faint : C.ink} strokeWidth={ghost ? 2 : 3.2} strokeLinecap="round" />
          <path d={sp.far} fill="none" stroke={ghost ? C.faint : C.ink} strokeWidth={ghost ? 2 : 3.2} strokeLinecap="round" />
          <path d={sp.near} fill={C.paper} stroke={ghost ? C.faint : C.ink} strokeWidth={ghost ? 2 : 3.2} />
        </g>
      ),
    };
  };
  return [
    mkBox('torso', [0, 0.05, 0], [1.15, 1.3, 0.72]),
    mkSphere('head', [0, 1.05, 0], 0.46),
    mkCyl('armL', { c: [-0.92, 0.05, 0], axis: norm([-0.1, 1, 0]), len: 1.15, r: 0.17 }),
    mkCyl('armR', { c: [0.92, 0.05, 0], axis: norm([0.1, 1, 0]), len: 1.15, r: 0.17 }),
    mkBox('legL', [-0.3, -1.1, 0], [0.42, 0.9, 0.46]),
    mkBox('legR', [0.3, -1.1, 0], [0.42, 0.9, 0.46]),
  ];
}

function combinedForms(s: Stage) {
  const v = ROBOT_VIEW;
  const parts = robotParts(v).sort((a, b) => a.z - b.z);
  const GY = -1.55;
  const contacts: V3[] = [[0, 0.62, 0], [-0.58, 0.45, 0], [0.58, 0.45, 0], [-0.3, GY, 0], [0.3, GY, 0]];
  const ground = groundPatch(v, GY, [1.5, 1.0], C.ground, 0.5);
  if (s === 1) return <g>{parts.map((p) => p.id === 'torso' ? <g key={p.id}>{p.draw({ ghost: false })}</g> : <g key={p.id}>{p.draw({ ghost: true })}</g>)}</g>;
  if (s === 2) return <g>{parts.filter((p) => p.id === 'torso').map((p) => p.draw({ ghost: false }))}</g>;
  if (s === 3) return <g>{parts.map((p) => p.draw({ ghost: false }))}</g>;
  const dots = contacts.map((c, i) => { const p = toScreen(c, v); return <Dot key={i} x={p[0]} y={p[1]} r={4.5} color={C.guide} ring />; });
  if (s === 4) return <g>{ground}{parts.map((p) => p.draw({ ghost: false }))}{dots}</g>;
  const p = (c: V3) => toScreen(c, v);
  return (
    <g>
      {ground}{parts.map((q) => q.draw({ ghost: false }))}{dots}
      <Marker n={1} x={252} y={64} tx={p([0.55, 0.2, 0.2])[0]} ty={p([0.55, 0.2, 0.2])[1]} />
      <Marker n={2} x={92} y={30} tx={p(contacts[0])[0]} ty={p(contacts[0])[1]} />
      <Marker n={3} x={36} y={86} tx={p(contacts[1])[0]} ty={p(contacts[1])[1]} />
      <Marker n={4} x={284} y={168} tx={p([1.4, GY, 0.6])[0]} ty={p([1.4, GY, 0.6])[1]} />
    </g>
  );
}

/* ------------------------------------------------------------------ unit 3 */

const LIGHT_VIEW = (o: Partial<View> = {}) => sphereView({ s: 50, cy: 86, ...o });

function lightDirection(s: Stage) {
  const v = LIGHT_VIEW();
  if (s === 1) return <Sphere view={v} ground cast halftone flat core reflect />;
  if (s === 2) return <Sphere view={v} ground cast halftone flat core reflect arrow />;
  if (s === 3) return <Sphere view={v} ground arrow terminator />;
  if (s === 4) return <Sphere view={v} ground arrow terminator flat />;
  const sg = new SphereGeom(rot([0, 0, 0], v), 1, v);
  const tPts = sg.visibleArc(LIGHT, 0);
  const t = tPts[Math.floor(tPts.length * 0.35)];
  const sh = sg.at(norm([0.5, -0.55, 0.45]));
  return (
    <g>
      <Sphere view={v} ground arrow terminator flat />
      <Marker n={1} x={46} y={30} tx={72} ty={52} /><Marker n={2} x={t[0] - 40} y={t[1] + 56} tx={t[0]} ty={t[1]} /><Marker n={3} x={sh[0] + 70} y={sh[1] - 22} tx={sh[0]} ty={sh[1]} />
    </g>
  );
}

function coreCast(s: Stage) {
  const v = LIGHT_VIEW();
  if (s === 1) return <Sphere view={v} ground arrow terminator />;
  if (s === 2) return <Sphere view={v} ground arrow flat core terminator />;
  if (s === 3) return <Sphere view={v} ground arrow flat core cast />;
  if (s === 4) return <Sphere view={v} ground arrow flat core cast occlusion />;
  const sg = new SphereGeom(rot([0, 0, 0], v), 1, v);
  const core = sg.at(norm([0.1, -0.3, 0.9]));
  const Ng = rot([0, 1, 0], v);
  const G = proj(mul(Ng, -1), v);
  const far = sg.castPoints(LIGHT, Ng, mul(Ng, -1)).reduce((m, q) => (q[0] > m[0] ? q : m));
  return (
    <g>
      <Sphere view={v} ground arrow flat core cast occlusion />
      <Marker n={1} x={core[0] + 66} y={core[1] - 46} tx={core[0] + 8} ty={core[1] - 12} />
      <Marker n={2} x={far[0] - 4} y={far[1] + 34} tx={far[0] - 20} ty={far[1] - 2} />
      <Marker n={3} x={G[0] - 14} y={G[1] + 36} tx={G[0] + 4} ty={G[1] - 3} />
    </g>
  );
}

function shadingSphere(s: Stage) {
  const v = LIGHT_VIEW({ s: 54, cy: 92 });
  if (s === 1) return <Sphere view={v} flat />;
  if (s === 2) return <Sphere view={v} flat core />;
  if (s === 3) return <Sphere view={v} flat core halftone />;
  if (s === 4) return <Sphere view={v} flat core halftone reflect />;
  const sg = new SphereGeom(rot([0, 0, 0], v), 1, v);
  const pt = (n: V3) => sg.at(norm(n));
  return (
    <g>
      <Sphere view={v} ground arrow flat core halftone reflect cast occlusion />
      <Marker n={1} x={30} y={26} tx={pt([-0.2, 0.55, 0.8])[0]} ty={pt([-0.2, 0.55, 0.8])[1]} />
      <Marker n={2} x={290} y={30} tx={pt([0.15, 0.2, 0.97])[0]} ty={pt([0.15, 0.2, 0.97])[1]} />
      <Marker n={3} x={290} y={92} tx={pt([0.35, -0.3, 0.88])[0]} ty={pt([0.35, -0.3, 0.88])[1]} />
      <Marker n={4} x={290} y={136} tx={pt([0.92, -0.38, 0.1])[0]} ty={pt([0.92, -0.38, 0.1])[1]} />
    </g>
  );
}

const COMBO_VIEW: View = { yaw: rad(-16), pitch: rad(24), D: null, s: 42, cx: 160, cy: 98 };

function shadedForms(s: Stage) {
  const v = COMBO_VIEW;
  const Lc = LIGHT;
  const mode: Mode = s === 1 ? 'outline' : s === 2 || s === 3 ? 'flat' : 'full';
  const GY = -1;
  const box = new BoxGeom({ c: [-1.75, -0.35, 0], size: [1.2, 1.3, 1.2], turn: rad(12) }, v);
  const sphC: V3 = [0.05, 0, 0.1];
  const sph = new SphereGeom(rot(sphC, v), 1, v);
  const cyl: Cyl = { c: [1.9, -0.25, 0], axis: [0, 1, 0], len: 1.5, r: 0.55 };
  const Lw = unrot(Lc, v);
  const showCast = s !== 1 && s !== 2;
  const ring = (c: V3, r: number): V3[] => Array.from({ length: 48 }, (_, i) => [c[0] + r * Math.cos((i / 48) * Math.PI * 2), c[1], c[2] + r * Math.sin((i / 48) * Math.PI * 2)] as V3);
  const boxCast = shadowFromPoints(box.world, v, Lc, GY);
  const cylCast = shadowFromPoints([...ring([cyl.c[0], cyl.c[1] + cyl.len / 2, cyl.c[2]], cyl.r), ...ring([cyl.c[0], GY, cyl.c[2]], cyl.r)], v, Lc, GY);
  const Ng = rot([0, 1, 0], v);
  const sphCast = sph.castPoints(Lc, Ng, add(sph.Cc, mul(Ng, -1)));
  const strips = cylinderStrips(cyl, v, Lc);
  const arrowFrom: P2 = [34, 28];
  const capTone = toneOf(rot([0, 1, 0], v)[0] * 0 + Ng[0] * Lc[0] + Ng[1] * Lc[1] + Ng[2] * Lc[2], mode);
  const sph0 = sph.center;
  return (
    <g>
      {groundPatch(v, GY, [3.6, 2.2])}
      {showCast && <g><path d={hullPath(boxCast)} fill={C.cast} /><path d={hullPath(cylCast)} fill={C.cast} /><path d={hullPath(sphCast)} fill={C.cast} /></g>}
      {[0, 1, 2, 3, 4, 5].map((i) => box.faceVisible[i] ? <path key={i} d={box.facePath(i)} fill={toneOf(box.lightOn(i, Lc), mode)} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" /> : null)}
      <circle cx={sph0[0]} cy={sph0[1]} r={sph.radius} fill={C.paper} />
      {mode !== 'outline' && <path d={sph.shadowSide(Lc, 0)} fill={C.flat} />}
      {mode === 'full' && <path d={sph.band(Lc, 0, 0.42)} fill={C.halftone} />}
      {mode === 'full' && <path d={sph.band(Lc, -0.3, 0)} fill={C.core} />}
      <circle cx={sph0[0]} cy={sph0[1]} r={sph.radius} fill="none" stroke={C.ink} strokeWidth={3} />
      {strips.map((st, i) => <path key={i} d={st.d} fill={toneOf(st.v, mode)} stroke={toneOf(st.v, mode)} strokeWidth={0.6} />)}
      <path d={topCap(cyl, v)} fill={capTone} stroke={C.ink} strokeWidth={3} />
      <path d={path(new CylGeom(cyl, v).bodyPolygon(), true)} fill="none" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
      <Line d={path([arrowFrom, [arrowFrom[0] + 38, arrowFrom[1] + 28]])} color={C.hint} w={3.2} arrow />
      <Label x={arrowFrom[0] - 2} y={arrowFrom[1] - 8} text="light" color={C.hint} anchor="start" size={12} />
      {s === 'example' && <>
        <Marker n={1} x={30} y={72} tx={arrowFrom[0] + 14} ty={arrowFrom[1] + 10} />
        <Marker n={2} x={sph0[0] + 2} y={176} tx={sph0[0] + 22} ty={sph0[1] + 26} />
        <Marker n={3} x={250} y={176} tx={boxCast.length ? hull(boxCast).reduce((m, q) => (q[0] > m[0] ? q : m))[0] : 200} ty={hull(boxCast).reduce((m, q) => (q[0] > m[0] ? q : m))[1]} />
        <Marker n={4} x={292} y={72} tx={proj(add(rot(cyl.c, v), [0.5, -0.1, 0.1]), v)[0]} ty={proj(add(rot(cyl.c, v), [0.5, -0.1, 0.1]), v)[1]} />
      </>}
      {Lw ? null : null}
    </g>
  );
}

/* ------------------------------------------------------------------ registry */

const SCENES: Record<string, (s: Stage) => ReactNode> = {
  'u1-l1': ghostedLines,
  'u1-l2': ghostedCurves,
  'u1-l3': ellipses,
  'u1-l4': ellipsesOnForm,
  'u2-l1': boxes,
  'u2-l2': rotatedBoxes,
  'u2-l3': spheresAndContours,
  'u2-l4': cylinders,
  'u2-l5': combinedForms,
  'u3-l1': lightDirection,
  'u3-l2': coreCast,
  'u3-l3': shadingSphere,
  'u3-l4': shadedForms,
  ...UNIT4_SCENES,
  ...UNIT5_SCENES,
  ...UNIT6_SCENES,
  ...UNIT7_SCENES,
  ...UNIT8_SCENES,
};

export const hasFigure = (lessonId: string) => lessonId in SCENES;

export function FigureSvg({ lessonId, stage, title }: { lessonId: string; stage: Stage; title: string }) {
  const scene = SCENES[lessonId];
  return (
    <div className="figure">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="block h-auto w-full" preserveAspectRatio="xMidYMid meet">
        <Defs />
        {scene ? scene(stage) : null}
      </svg>
    </div>
  );
}
