import type { ReactNode } from 'react';
import { C, Dot, Line, smooth } from './kit';
import type { P2 } from './geom';

/** A hand-placed standing pose in the 320 by 200 figure space, for the gesture lessons. */
export interface Pose {
  head: P2; neck: P2; r: number;
  shL: P2; shR: P2; elL: P2; elR: P2; wrL: P2; wrR: P2;
  rib: P2; pel: P2;
  hipL: P2; hipR: P2; knL: P2; knR: P2; anL: P2; anR: P2;
  action: P2[];
  /** The foot that carries the weight. */
  weight: P2;
}

/** Weight on the left foot, shoulders tilting up to the right and hips down to the right. */
export const POSE_A: Pose = {
  head: [140, 26], neck: [140, 42], r: 13,
  shL: [114, 54], shR: [166, 44], elL: [100, 84], elR: [180, 72], wrL: [104, 112], wrR: [194, 98],
  rib: [140, 66], pel: [147, 108],
  hipL: [128, 104], hipR: [166, 112], knL: [131, 146], knR: [178, 148], anL: [138, 184], anR: [172, 184],
  action: [[142, 12], [139, 44], [143, 72], [150, 108], [140, 150], [138, 186]],
  weight: [138, 184],
};

/** Weight on the right foot, one arm raised and the free knee bent forward. */
export const POSE_B: Pose = {
  head: [176, 28], neck: [172, 44], r: 13,
  shL: [148, 42], shR: [198, 54], elL: [128, 30], elR: [214, 84], wrL: [120, 10], wrR: [210, 114],
  rib: [173, 64], pel: [174, 108],
  hipL: [158, 112], hipR: [190, 104], knL: [150, 146], knR: [184, 146], anL: [134, 182], anR: [176, 184],
  action: [[160, 14], [170, 44], [176, 74], [172, 110], [180, 150], [176, 186]],
  weight: [176, 184],
};

export type PosePart = 'head' | 'rib' | 'pel' | 'arms' | 'legs' | 'joints' | 'shoulders' | 'hips' | 'action' | 'plumb';

const angle = (a: P2, b: P2) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;

function Bar({ a, b, w, ink }: { a: P2; b: P2; w: number; ink: string }) {
  const d = `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  return (
    <g>
      <path d={d} stroke={ink} strokeWidth={w + 2.4} strokeLinecap="round" fill="none" />
      <path d={d} stroke={C.paper} strokeWidth={w} strokeLinecap="round" fill="none" />
    </g>
  );
}

/** Extends the segment a to b by `k` of its length at both ends. */
function extend(a: P2, b: P2, k: number): [P2, P2] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return [[a[0] - dx * k, a[1] - dy * k], [b[0] + dx * k, b[1] + dy * k]];
}

export function PoseFigure({ pose, parts, ghost, tx = 0, ty = 0, k = 1 }: { pose: Pose; parts: PosePart[]; ghost?: boolean; tx?: number; ty?: number; k?: number }) {
  const has = (p: PosePart) => parts.includes(p);
  const ink = ghost ? C.faint : C.ink;
  const sw = ghost ? 2 : 2.8;
  const out: ReactNode[] = [];
  const hips: [P2, P2] = [pose.hipL, pose.hipR];
  const shoulders: [P2, P2] = [pose.shL, pose.shR];

  if (has('legs')) {
    out.push(<Bar key="t1" a={pose.hipL} b={pose.knL} w={11} ink={ink} />, <Bar key="t2" a={pose.hipR} b={pose.knR} w={11} ink={ink} />);
    out.push(<Bar key="s1" a={pose.knL} b={pose.anL} w={9} ink={ink} />, <Bar key="s2" a={pose.knR} b={pose.anR} w={9} ink={ink} />);
  }
  if (has('arms')) {
    out.push(<Bar key="u1" a={pose.shL} b={pose.elL} w={8} ink={ink} />, <Bar key="u2" a={pose.shR} b={pose.elR} w={8} ink={ink} />);
    out.push(<Bar key="f1" a={pose.elL} b={pose.wrL} w={7} ink={ink} />, <Bar key="f2" a={pose.elR} b={pose.wrR} w={7} ink={ink} />);
  }
  if (has('pel')) {
    const a = angle(...hips);
    out.push(<rect key="pel" x={pose.pel[0] - 22} y={pose.pel[1] - 11} width={44} height={22} rx={8} transform={`rotate(${a} ${pose.pel[0]} ${pose.pel[1]})`} fill={C.paper} stroke={ink} strokeWidth={sw} />);
  }
  if (has('rib')) {
    const a = angle(...shoulders);
    out.push(<ellipse key="rib" cx={pose.rib[0]} cy={pose.rib[1]} rx={27} ry={21} transform={`rotate(${a} ${pose.rib[0]} ${pose.rib[1]})`} fill={C.paper} stroke={ink} strokeWidth={sw} />);
  }
  if (has('head')) out.push(<circle key="head" cx={pose.head[0]} cy={pose.head[1]} r={pose.r} fill={C.paper} stroke={ink} strokeWidth={sw} />);
  if (has('shoulders')) {
    const [a, b] = extend(pose.shL, pose.shR, 0.25);
    out.push(<Line key="sh" d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} color={C.guide} w={2.8} />);
  }
  if (has('hips')) {
    const [a, b] = extend(pose.hipL, pose.hipR, 0.3);
    out.push(<Line key="hp" d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} color={C.guide} w={2.8} />);
  }
  if (has('plumb')) {
    out.push(<Line key="pl" d={`M${pose.neck[0]} ${pose.neck[1]}L${pose.neck[0]} 190`} color={C.guide} w={2} dash="6 5" />);
    out.push(<Line key="gr" d={`M${pose.neck[0] - 30} 190L${pose.neck[0] + 30} 190`} color={C.faint} w={2} />);
  }
  if (has('joints')) {
    const pts = [pose.shL, pose.shR, pose.elL, pose.elR, pose.wrL, pose.wrR, pose.hipL, pose.hipR, pose.knL, pose.knR, pose.anL, pose.anR];
    pts.forEach((p, i) => out.push(<Dot key={`j${i}`} x={p[0]} y={p[1]} r={3} color={C.guide} />));
  }
  if (has('action')) out.push(<Line key="act" d={smooth(pose.action)} color={C.hint} w={3.6} />);
  return <g transform={`translate(${tx} ${ty}) scale(${k})`}>{out}</g>;
}

