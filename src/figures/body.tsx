import type { ReactNode } from 'react';
import { C, Dot, Label, Line } from './kit';
import type { P2 } from './geom';

/**
 * A front-view schematic figure built from stacked forms, measured in heads.
 * `h` is one head's height in the figure; `top` is the y of the crown; `heads` is the figure's total height in heads.
 * Heights below are in head units counted down from the crown.
 */

export interface BodyOpts {
  cx: number;
  top: number;
  h: number;
  heads?: number;
  /** Which forms to draw. */
  parts?: ('head' | 'neck' | 'ribcage' | 'pelvis' | 'spine' | 'arms' | 'legs' | 'hands' | 'feet' | 'joints')[];
  ghost?: boolean;
  /** Head width as a fraction of head height. */
  headW?: number;
  /** Limb thickness in head widths. */
  limb?: number;
}

export interface Joints {
  crown: P2; chin: P2;
  neck: P2; shoulderL: P2; shoulderR: P2;
  chest: P2; waist: P2; crotch: P2;
  hipL: P2; hipR: P2;
  elbowL: P2; elbowR: P2; wristL: P2; wristR: P2; fingerL: P2; fingerR: P2;
  kneeL: P2; kneeR: P2; ankleL: P2; ankleR: P2; sole: P2;
}

/** How a build with `heads` total heads compresses or stretches everything below the chin. */
export function build(heads: number) {
  const f = (heads - 1) / 6;
  const U = (u: number) => (u <= 1 ? u : 1 + (u - 1) * f);
  const wf = Math.min(1, 0.55 + 0.45 * f);
  const sf = Math.min(1.1, Math.max(0.45, f));
  return { f, U, wf, sf };
}

export function joints(o: BodyOpts): Joints {
  const { cx, top, h } = o;
  const heads = o.heads ?? 7;
  const { U, wf, f } = build(heads);
  const y = (u: number) => top + U(u) * h;
  const crotchU = 3.5;
  const kneeY = (y(crotchU) + (top + heads * h)) / 2;
  const mirror = (dx: number, yy: number): [P2, P2] => [[cx - dx * wf * h, yy], [cx + dx * wf * h, yy]];
  const [shL, shR] = mirror(0.72, y(1.38));
  const [hipL, hipR] = mirror(0.3, y(crotchU - 0.08));
  const [elL, elR] = mirror(0.92, y(3.0));
  const [wrL, wrR] = mirror(0.98, y(crotchU));
  const [fiL, fiR] = mirror(1.02, y(crotchU) + 0.8 * h * Math.min(1, f + 0.25));
  const [knL, knR] = mirror(0.32, kneeY);
  const [anL, anR] = mirror(0.3, top + heads * h - 0.3 * h * Math.min(1, f + 0.25));
  return {
    crown: [cx, top], chin: [cx, top + h],
    neck: [cx, y(1.25)], shoulderL: shL, shoulderR: shR,
    chest: [cx, y(2)], waist: [cx, y(3)], crotch: [cx, y(crotchU)],
    hipL, hipR, elbowL: elL, elbowR: elR, wristL: wrL, wristR: wrR, fingerL: fiL, fingerR: fiR,
    kneeL: knL, kneeR: knR, ankleL: anL, ankleR: anR, sole: [cx, top + heads * h],
  };
}

/** A limb drawn as an outlined, rounded bar. */
function Bar({ a, b, w, ghost, id }: { a: P2; b: P2; w: number; ghost?: boolean; id: string }) {
  const d = `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  const ink = ghost ? C.faint : C.ink;
  return (
    <g key={id}>
      <path d={d} stroke={ink} strokeWidth={w + 2.6} strokeLinecap="round" fill="none" />
      <path d={d} stroke={C.paper} strokeWidth={w} strokeLinecap="round" fill="none" />
    </g>
  );
}

export function Body(o: BodyOpts) {
  const j = joints(o);
  const { cx, top, h } = o;
  const heads = o.heads ?? 7;
  const { U, wf, sf } = build(heads);
  const parts = new Set(o.parts ?? ['head', 'neck', 'ribcage', 'pelvis', 'arms', 'legs']);
  const ghost = o.ghost;
  const ink = ghost ? C.faint : C.ink;
  const lw = h * (o.limb ?? 0.42) * Math.max(wf, 0.75);
  const sw = ghost ? 2 : 2.8;
  const y = (u: number) => top + U(u) * h;
  const out: ReactNode[] = [];

  if (parts.has('legs')) {
    out.push(<Bar key="thL" id="thL" a={j.hipL} b={j.kneeL} w={lw * 1.15} ghost={ghost} />, <Bar key="thR" id="thR" a={j.hipR} b={j.kneeR} w={lw * 1.15} ghost={ghost} />);
    out.push(<Bar key="shL" id="shL" a={j.kneeL} b={j.ankleL} w={lw * 0.85} ghost={ghost} />, <Bar key="shR" id="shR" a={j.kneeR} b={j.ankleR} w={lw * 0.85} ghost={ghost} />);
  }
  if (parts.has('feet')) {
    for (const [a, side] of [[j.ankleL, -1], [j.ankleR, 1]] as [P2, number][]) {
      out.push(<path key={`ft${side}`} d={`M${a[0] - side * 2} ${a[1]}L${a[0] + side * h * 0.1} ${j.sole[1]}L${a[0] + side * h * 0.9 * wf} ${j.sole[1]}Z`} fill={C.paper} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />);
    }
  }
  if (parts.has('arms')) {
    out.push(<Bar key="uaL" id="uaL" a={j.shoulderL} b={j.elbowL} w={lw * 0.8} ghost={ghost} />, <Bar key="uaR" id="uaR" a={j.shoulderR} b={j.elbowR} w={lw * 0.8} ghost={ghost} />);
    out.push(<Bar key="faL" id="faL" a={j.elbowL} b={j.wristL} w={lw * 0.65} ghost={ghost} />, <Bar key="faR" id="faR" a={j.elbowR} b={j.wristR} w={lw * 0.65} ghost={ghost} />);
  }
  if (parts.has('hands')) {
    out.push(<Bar key="hL" id="hL" a={j.wristL} b={j.fingerL} w={lw * 0.6} ghost={ghost} />, <Bar key="hR" id="hR" a={j.wristR} b={j.fingerR} w={lw * 0.6} ghost={ghost} />);
  }
  if (parts.has('pelvis')) {
    const pw = h * 0.58 * wf;
    out.push(<rect key="pelvis" x={cx - pw} y={y(2.78)} width={pw * 2} height={h * 0.82 * sf} rx={h * 0.28 * sf} fill={C.paper} stroke={ink} strokeWidth={sw} />);
  }
  if (parts.has('ribcage')) {
    out.push(<ellipse key="rib" cx={cx} cy={y(1.95)} rx={h * 0.62 * wf} ry={h * 0.78 * sf} fill={C.paper} stroke={ink} strokeWidth={sw} />);
  }
  if (parts.has('neck')) {
    out.push(<Bar key="neck" id="neck" a={[cx, y(0.95)]} b={[cx, y(1.4)]} w={h * 0.26 * wf} ghost={ghost} />);
    out.push(<Line key="shoulders" d={`M${j.shoulderL[0]} ${j.shoulderL[1]}L${j.shoulderR[0]} ${j.shoulderR[1]}`} w={sw} color={ghost ? C.faint : C.guide} dash="5 4" />);
  }
  if (parts.has('head')) {
    out.push(<ellipse key="head" cx={cx} cy={y(0.5)} rx={h * (o.headW ?? 0.4)} ry={h * 0.5} fill={C.paper} stroke={ink} strokeWidth={sw} />);
  }
  if (parts.has('spine')) {
    out.push(<Line key="spine" d={`M${cx} ${y(1)}L${cx} ${y(3.55)}`} w={2.6} color={C.guide} dash="5 4" />);
  }
  if (parts.has('joints')) {
    const pts: P2[] = [j.shoulderL, j.shoulderR, j.elbowL, j.elbowR, j.wristL, j.wristR, j.hipL, j.hipR, j.kneeL, j.kneeR, j.ankleL, j.ankleR];
    pts.forEach((p, i) => out.push(<Dot key={`j${i}`} x={p[0]} y={p[1]} r={3} color={C.guide} />));
  }
  return <g>{out}</g>;
}

/** Evenly spaced head-unit ticks down one side, with a number on each. */
export function HeadRuler({ x, top, h, heads = 7, side = 'left' }: { x: number; top: number; h: number; heads?: number; side?: 'left' | 'right' }) {
  const dir = side === 'left' ? -1 : 1;
  const ticks: ReactNode[] = [];
  for (let i = 0; i <= heads; i++) {
    const yy = top + i * h;
    ticks.push(<line key={`t${i}`} x1={x} y1={yy} x2={x + dir * 12} y2={yy} stroke={C.guide} strokeWidth={2} strokeLinecap="round" />);
    if (i > 0) ticks.push(<Label key={`l${i}`} x={x + dir * 18} y={top + (i - 0.5) * h + 4} text={String(i)} anchor={side === 'left' ? 'end' : 'start'} color={C.guide} size={11} />);
  }
  ticks.push(<line key="rail" x1={x} y1={top} x2={x} y2={top + heads * h} stroke={C.guide} strokeWidth={2} />);
  return <g>{ticks}</g>;
}

/** A thin level line across the figure with a label at one end. */
export function Level({ y, x1, x2, text, color = C.guide, anchor = 'start' }: { y: number; x1: number; x2: number; text?: string; color?: string; anchor?: 'start' | 'end' }) {
  return (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={color} strokeWidth={1.8} strokeDasharray="5 4" />
      {text && <Label x={anchor === 'start' ? x2 + 6 : x1 - 6} y={y + 4} text={text} anchor={anchor} color={color} size={11} />}
    </g>
  );
}
