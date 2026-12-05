import type { ReactNode } from 'react';
import type { Stage } from './lessons';
import { C, Label, Marker } from './kit';
import { Body, HeadRuler, Level, joints, type BodyOpts } from './body';

/* ------------------------------------------------------------------ unit 5: proportion */

const TOP = 12;
const H = 24;
const FIG: BodyOpts = { cx: 190, top: TOP, h: H, heads: 7, parts: ['head', 'neck', 'ribcage', 'pelvis', 'arms', 'legs', 'hands'] };
const ALL = ['head', 'neck', 'ribcage', 'pelvis', 'arms', 'legs', 'hands', 'feet'] as BodyOpts['parts'];

/** u5-l1: heads as a ruler. */
function headsAsRuler(s: Stage): ReactNode {
  const b: BodyOpts = { ...FIG, parts: ALL };
  const j = joints(b);
  const lv = (y: number, text: string) => <Level key={text} y={y} x1={b.cx - 62} x2={b.cx + 62} text={text} />;
  if (s === 1) {
    return (
      <g>
        <Body {...b} parts={['head']} />
        <HeadRuler x={100} top={TOP} h={H} heads={1} />
        <Label x={b.cx} y={TOP + H + 28} text="one head is your ruler" color={C.guide} />
      </g>
    );
  }
  if (s === 2) return <g><Body {...b} ghost /><HeadRuler x={100} top={TOP} h={H} heads={7} /><Label x={b.cx + 56} y={190} text="stack seven heads" color={C.guide} /></g>;
  const levels = [lv(j.chin[1], 'chin'), lv(j.chest[1] + 0, 'chest'), lv(j.waist[1], 'waist'), lv(j.crotch[1], 'crotch')];
  if (s === 3) return <g><Body {...b} /><HeadRuler x={100} top={TOP} h={H} heads={7} />{levels}</g>;
  const more = [lv(j.kneeL[1], 'knees'), lv(j.sole[1], 'soles')];
  if (s === 4) return <g><Body {...b} /><HeadRuler x={100} top={TOP} h={H} heads={7} />{levels}{more}</g>;
  return (
    <g>
      <Body {...b} /><HeadRuler x={100} top={TOP} h={H} heads={7} />{levels}{more}
      <Marker n={1} x={52} y={60} tx={96} ty={TOP + 2.5 * H} />
      <Marker n={2} x={52} y={104} tx={j.crotch[0] - 62} ty={j.crotch[1]} />
      <Marker n={3} x={52} y={142} tx={j.kneeL[0] - 30} ty={j.kneeL[1]} />
      <Marker n={4} x={52} y={178} tx={j.sole[0] - 62} ty={j.sole[1]} />
    </g>
  );
}

/** u5-l2: landmarks. */
function bodyLandmarks(s: Stage): ReactNode {
  const b: BodyOpts = { ...FIG, cx: 160 };
  const j = joints(b);
  const x1 = 96;
  const x2 = 226;
  const lv = (y: number, text: string) => <Level key={text} y={y} x1={x1} x2={x2} text={text} />;
  const shoulders = lv(j.shoulderL[1], 'shoulders');
  const elbows = lv(j.elbowL[1], 'elbows, waist');
  const wrists = lv(j.wristL[1], 'wrists, crotch');
  const tips = lv(j.fingerL[1], 'fingertips');
  const knees = lv(j.kneeL[1], 'knees');
  if (s === 1) return <g><Body {...b} />{shoulders}</g>;
  if (s === 2) return <g><Body {...b} />{shoulders}{elbows}</g>;
  if (s === 3) return <g><Body {...b} />{shoulders}{elbows}{wrists}</g>;
  if (s === 4) return <g><Body {...b} />{shoulders}{elbows}{wrists}{tips}{knees}</g>;
  return (
    <g>
      <Body {...b} />{shoulders}{elbows}{wrists}{tips}{knees}
      <Marker n={1} x={52} y={44} tx={j.shoulderL[0]} ty={j.shoulderL[1]} />
      <Marker n={2} x={52} y={88} tx={j.elbowL[0]} ty={j.elbowL[1]} />
      <Marker n={3} x={52} y={124} tx={j.wristL[0]} ty={j.wristL[1]} />
      <Marker n={4} x={52} y={156} tx={j.kneeL[0]} ty={j.kneeL[1]} />
    </g>
  );
}

function Bracket({ x, y1, y2, text, side = 'right', color = C.hint }: { x: number; y1: number; y2: number; text: string; side?: 'left' | 'right'; color?: string }) {
  const dir = side === 'right' ? 1 : -1;
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={2.2} />
      <line x1={x - 5} y1={y1} x2={x + 5} y2={y1} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <line x1={x - 5} y1={y2} x2={x + 5} y2={y2} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <Label x={x + dir * 10} y={(y1 + y2) / 2 + 4} text={text} anchor={side === 'right' ? 'start' : 'end'} color={color} size={11} />
    </g>
  );
}

/** u5-l3: limb lengths. */
function limbLengths(s: Stage): ReactNode {
  const b: BodyOpts = { ...FIG, cx: 150, parts: ALL };
  const j = joints(b);
  const arm = <Bracket key="arm" x={j.fingerR[0] + 26} y1={j.shoulderR[1]} y2={j.fingerR[1]} text="arm: about 3 heads" />;
  const leg = <Bracket key="leg" x={j.hipL[0] - 40} y1={j.crotch[1]} y2={j.sole[1]} side="left" text="leg: 3½ heads" />;
  const face = <Bracket key="face" x={b.cx - 30} y1={j.crown[1]} y2={j.chin[1]} side="left" text="face" />;
  const hand = <Bracket key="hand" x={j.wristR[0] + 10} y1={j.wristR[1]} y2={j.fingerR[1]} text="hand ≈ face" />;
  const fx = j.ankleR[0];
  const foot = (
    <g key="foot">
      <line x1={fx + 3} y1={j.sole[1] + 9} x2={fx + 0.9 * H * 0.9} y2={j.sole[1] + 9} stroke={C.hint} strokeWidth={2.2} />
      <Label x={fx + 0.9 * H * 0.9 + 6} y={j.sole[1] + 13} text="foot ≈ head" anchor="start" color={C.hint} size={11} />
    </g>
  );
  if (s === 1) return <g><Body {...b} />{arm}</g>;
  if (s === 2) return <g><Body {...b} />{arm}{leg}</g>;
  if (s === 3) return <g><Body {...b} />{face}{hand}</g>;
  if (s === 4) return <g><Body {...b} />{foot}{face}</g>;
  return (
    <g>
      <Body {...b} />{arm}{leg}{face}{hand}{foot}
      <Marker n={1} x={282} y={34} tx={j.shoulderR[0] + 30} ty={j.shoulderR[1] + 8} />
      <Marker n={2} x={24} y={100} tx={j.hipL[0] - 40} ty={(j.crotch[1] + j.sole[1]) / 2 - 8} />
      <Marker n={3} x={296} y={128} tx={j.wristR[0] + 12} ty={(j.wristR[1] + j.fingerR[1]) / 2 + 3} />
      <Marker n={4} x={296} y={166} tx={fx + 24} ty={j.sole[1] + 9} />
    </g>
  );
}

const BUILDS = [
  { heads: 3, cx: 50, name: '3 heads' },
  { heads: 6, cx: 135, name: '6 heads' },
  { heads: 7, cx: 205, name: '7 heads' },
  { heads: 8, cx: 275, name: '8 heads' },
];
const BT = 22;
const BH = 150;

/** u5-l4: different builds at the same height. */
function differentBuilds(s: Stage): ReactNode {
  const shown: Record<string, number[]> = { 1: [7], 2: [7, 8], 3: [7, 8, 6], 4: [3, 6, 7, 8], example: [3, 6, 7, 8] };
  const key = typeof s === 'number' ? String(s) : s;
  const figs = BUILDS.filter((b) => shown[key].includes(b.heads));
  const out = figs.map((f) => {
    const h = BH / f.heads;
    return (
      <g key={f.heads}>
        <Body cx={f.cx} top={BT} h={h} heads={f.heads} parts={f.heads === 3 ? ['head', 'ribcage', 'pelvis', 'arms', 'legs', 'hands', 'feet'] : ALL} />
        <Label x={f.cx} y={190} text={f.name} />
      </g>
    );
  });
  const frame = (
    <g>
      <Level y={BT} x1={8} x2={312} color={C.guideSoft} />
      <Level y={BT + BH} x1={8} x2={312} color={C.guideSoft} />
    </g>
  );
  if (s !== 'example') return <g>{frame}{out}</g>;
  return (
    <g>
      {frame}{out}
      <Marker n={1} x={94} y={20} tx={72} ty={BT + 24} />
      <Marker n={2} x={304} y={112} tx={279} ty={BT + BH * 0.72} />
      <Marker n={3} x={304} y={50} tx={304} ty={BT} />
      <Marker n={4} x={176} y={20} tx={152} ty={BT + 12} />
    </g>
  );
}

export const UNIT5_SCENES: Record<string, (s: Stage) => ReactNode> = {
  'u5-l1': headsAsRuler,
  'u5-l2': bodyLandmarks,
  'u5-l3': limbLengths,
  'u5-l4': differentBuilds,
};
