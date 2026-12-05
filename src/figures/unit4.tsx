import type { ReactNode } from 'react';
import type { Stage } from './lessons';
import { C, Label, Marker } from './kit';
import { Body } from './body';
import { Head, THIRD, headPoint, type HeadOpts } from './head';
import type { V3 } from './geom';

/* ------------------------------------------------------------------ unit 4: manga construction */

const HEAD: HeadOpts = { s: 52, cx: 160, cy: 76 };
const FULL = { centre: true, brow: true, cuts: true, jaw: true, thirds: true } as const;

/** u4-l1: ball, cut, jaw. */
function headBallAndCut(s: Stage): ReactNode {
  if (s === 1) return <><Head {...HEAD} show={{ centre: true, brow: true }} /><Label x={160} y={186} text="circle, centre line, brow line" /></>;
  if (s === 2) return <><Head {...HEAD} show={{ centre: true, brow: true, cuts: true }} /><Label x={160} y={186} text="slice a flat side off each edge" /></>;
  if (s === 3) return <><Head {...HEAD} show={FULL} /><Label x={160} y={186} text="hang the jaw below, join the cuts to the chin" /></>;
  if (s === 4) {
    const a: HeadOpts = { s: 40, cx: 90, cy: 64 };
    const b: HeadOpts = { s: 40, cx: 228, cy: 64, yaw: 28, pitch: 24 };
    return <><Head {...a} show={FULL} /><Head {...b} show={FULL} /><Label x={90} y={176} text="front" /><Label x={228} y={176} text="tilted and turned" /></>;
  }
  const t = (p: V3) => headPoint(HEAD, p);
  const cl = t([0, 0.62, 0.78]);
  const br = t([0.78, 0, 0.62]);
  const ct = t([-0.72, -0.4, 0.2]);
  const ch = t([0.1, -2 * THIRD, 0.56]);
  return (
    <>
      <Head {...HEAD} show={FULL} />
      <Marker n={1} x={252} y={30} tx={cl[0]} ty={cl[1]} />
      <Marker n={2} x={268} y={92} tx={br[0]} ty={br[1]} />
      <Marker n={3} x={52} y={52} tx={ct[0]} ty={ct[1]} />
      <Marker n={4} x={240} y={170} tx={ch[0]} ty={ch[1]} />
    </>
  );
}

/** Equal-thirds bracket down the right of the head. */
function Thirds({ o }: { o: HeadOpts }) {
  const y = (u: number) => headPoint(o, [0, u, 0])[1];
  const ys = [THIRD, 0, -THIRD, -2 * THIRD].map(y);
  const x = 240;
  return (
    <g>
      <line x1={x} y1={ys[0]} x2={x} y2={ys[3]} stroke={C.guide} strokeWidth={2} />
      {ys.map((yy, i) => <line key={i} x1={x - 6} y1={yy} x2={x + 6} y2={yy} stroke={C.guide} strokeWidth={2} strokeLinecap="round" />)}
      {[0, 1, 2].map((i) => <Label key={i} x={x + 14} y={(ys[i] + ys[i + 1]) / 2 + 4} text="1" anchor="start" color={C.guide} size={12} />)}
      <Label x={x} y={ys[3] + 18} text="equal thirds" color={C.guide} size={11} />
    </g>
  );
}

/** u4-l2: face guidelines. */
function faceGuidelines(s: Stage): ReactNode {
  const base = { centre: true, brow: true, cuts: true, jaw: true, thirds: true };
  if (s === 1) return <><Head {...HEAD} cx={140} show={base} /><Thirds o={{ ...HEAD, cx: 140 }} /></>;
  if (s === 2) return <><Head {...HEAD} show={{ ...base, eyeLine: true, eyes: true }} /><Label x={160} y={186} text="eyes sit on the eye line, one eye-width apart" /></>;
  if (s === 3) return <><Head {...HEAD} show={{ ...base, eyes: true, nose: true, mouth: true }} /><Label x={160} y={186} text="mouth a third of the way from nose to chin" /></>;
  const full = { ...base, eyes: true, nose: true, mouth: true, ears: true };
  if (s === 4) return <><Head {...HEAD} show={full} /><Label x={160} y={186} text="ears span brow line to nose line" /></>;
  const t = (p: V3) => headPoint(HEAD, p);
  const nose = t([0.6, -THIRD, 0.45]);
  const eye = t([-0.34, -0.3, 0.89]);
  const mouth = t([0.2, -0.92, 0.66]);
  const ear = t([0.78, -0.33, -0.12]);
  return (
    <>
      <Head {...HEAD} show={full} />
      <Marker n={1} x={262} y={122} tx={nose[0]} ty={nose[1]} />
      <Marker n={2} x={52} y={100} tx={eye[0]} ty={eye[1]} />
      <Marker n={3} x={248} y={164} tx={mouth[0]} ty={mouth[1]} />
      <Marker n={4} x={270} y={72} tx={ear[0]} ty={ear[1]} />
    </>
  );
}

/** u4-l3: turning the head. */
function turningHead(s: Stage): ReactNode {
  const steps: Record<number, { yaw: number; show: Record<string, boolean>; text: string }> = {
    1: { yaw: 20, show: { centre: true, brow: true }, text: 'turned 20°: the centre line slides toward the face' },
    2: { yaw: 40, show: { centre: true, brow: true, cuts: true }, text: 'turned 40°: one flat side now faces you' },
    3: { yaw: 65, show: { centre: true, brow: true, cuts: true, jaw: true, thirds: true }, text: 'turned 65°: the face plane is thin' },
    4: { yaw: 90, show: { centre: true, brow: true, cuts: true, jaw: true, thirds: true, ears: true }, text: 'side view: the ear sits on the flat side' },
  };
  if (typeof s === 'number') {
    const st = steps[s];
    return <><Head {...HEAD} pitch={8} yaw={st.yaw} show={st.show} /><Label x={160} y={186} text={st.text} /></>;
  }
  const o: HeadOpts = { ...HEAD, yaw: 40, pitch: 8 };
  const show = { centre: true, brow: true, cuts: true, jaw: true, thirds: true, ears: true, eyes: true };
  const t = (p: V3) => headPoint(o, p);
  const centre = t([0, 0.55, 0.835]);
  const plane = t([-0.72, -0.05, 0.05]);
  const ear = t([-0.78, -0.33, -0.12]);
  const eye = t([0.34, -0.3, 0.89]);
  return (
    <>
      <Head {...o} show={show} />
      <Marker n={1} x={262} y={36} tx={centre[0]} ty={centre[1]} />
      <Marker n={2} x={46} y={40} tx={plane[0]} ty={plane[1]} />
      <Marker n={3} x={44} y={140} tx={ear[0]} ty={ear[1]} />
      <Marker n={4} x={268} y={120} tx={eye[0]} ty={eye[1]} />
    </>
  );
}

/** u4-l4: the body as stacked forms. */
function stackedBody(s: Stage): ReactNode {
  const base = { cx: 160, top: 14, h: 24 };
  if (s === 1) return <g><Body {...base} parts={['head', 'ribcage', 'pelvis', 'spine']} /><Label x={250} y={64} text="ribcage" color={C.core} /><Label x={250} y={96} text="pelvis" color={C.core} /></g>;
  if (s === 2) return <g><Body {...base} parts={['head', 'neck', 'ribcage', 'pelvis', 'spine']} /><Label x={250} y={44} text="neck and shoulder line" color={C.core} /></g>;
  if (s === 3) return <g><Body {...base} parts={['head', 'neck', 'ribcage', 'pelvis', 'arms', 'legs']} /></g>;
  if (s === 4) return <g><Body {...base} parts={['head', 'neck', 'ribcage', 'pelvis', 'arms', 'legs', 'hands', 'feet', 'joints']} /></g>;
  return (
    <g>
      <Body {...base} parts={['head', 'neck', 'ribcage', 'pelvis', 'arms', 'legs', 'hands', 'feet', 'joints', 'spine']} />
      <Marker n={1} x={248} y={40} tx={174} ty={58} />
      <Marker n={2} x={252} y={100} tx={173} ty={94} />
      <Marker n={3} x={234} y={150} tx={168} ty={140} />
      <Marker n={4} x={76} y={70} tx={160} ty={78} />
    </g>
  );
}

export const UNIT4_SCENES: Record<string, (s: Stage) => ReactNode> = {
  'u4-l1': headBallAndCut,
  'u4-l2': faceGuidelines,
  'u4-l3': turningHead,
  'u4-l4': stackedBody,
};
