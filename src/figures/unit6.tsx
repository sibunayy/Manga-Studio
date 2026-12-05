import type { ReactNode } from 'react';
import type { Stage } from './lessons';
import { C, Label, Line, Marker, smooth } from './kit';
import { POSE_A, POSE_B, PoseFigure, type Pose, type PosePart } from './pose';

/* ------------------------------------------------------------------ unit 6: gesture and pose */

/** Shrinks the figure a little so a caption fits beneath it. */
function Fit({ children, text }: { children: ReactNode; text?: string }) {
  return (
    <g>
      <g transform="translate(11 0) scale(0.93)">{children}</g>
      {text && <Label x={160} y={197} text={text} />}
    </g>
  );
}

const BODY: PosePart[] = ['head', 'rib', 'pel', 'arms', 'legs'];

/** A scaled copy of a pose, with its coordinates moved to (tx, ty). */
const at = (p: [number, number], k: number, tx: number, ty: number): [number, number] => [p[0] * k + tx, p[1] * k + ty];

/** u6-l1: line of action. */
function lineOfAction(s: Stage): ReactNode {
  const A = POSE_A;
  if (s === 1) {
    return (
      <Fit text="find the one line through the whole pose">
        <PoseFigure pose={A} parts={BODY} ghost />
        <Line d={smooth(A.action)} color={C.guide} w={3} dash="7 6" />
      </Fit>
    );
  }
  if (s === 2) return <Fit text="one smooth stroke, drawn fast"><Line d={smooth(A.action)} color={C.ink} w={4.5} arrow /></Fit>;
  if (s === 3) return <Fit text="head circle, shoulder line, hip line"><PoseFigure pose={A} parts={['head', 'shoulders', 'hips', 'action']} /></Fit>;
  if (s === 4) return <Fit text="new pose, new line"><PoseFigure pose={POSE_B} parts={['head', 'shoulders', 'hips', 'action']} /></Fit>;
  return (
    <g>
      <PoseFigure pose={A} parts={BODY} ghost />
      <PoseFigure pose={A} parts={['shoulders', 'hips', 'action']} />
      <Marker n={1} x={252} y={34} tx={A.action[2][0]} ty={A.action[2][1]} />
      <Marker n={2} x={254} y={72} tx={A.shR[0]} ty={A.shR[1]} />
      <Marker n={3} x={254} y={134} tx={A.hipR[0] + 8} ty={A.hipR[1] + 2} />
      <Marker n={4} x={60} y={168} tx={A.weight[0]} ty={A.weight[1]} />
    </g>
  );
}

/** u6-l2: shoulders and hips tilt opposite ways. */
function shouldersAndHips(s: Stage): ReactNode {
  const A = POSE_A;
  const ghost = <PoseFigure pose={A} parts={BODY} ghost />;
  if (s === 1) return <Fit text="start with the line of action">{ghost}<PoseFigure pose={A} parts={['action']} /></Fit>;
  if (s === 2) return <Fit text="the shoulder line tilts across it">{ghost}<PoseFigure pose={A} parts={['action', 'shoulders']} /><Label x={210} y={36} text="tilts up to the right" anchor="start" color={C.guide} size={11} /></Fit>;
  if (s === 3) return <Fit text="the hip line tilts the other way">{ghost}<PoseFigure pose={A} parts={['action', 'shoulders', 'hips']} /><Label x={210} y={36} text="tilts up to the right" anchor="start" color={C.guide} size={11} /><Label x={204} y={128} text="tilts down to the right" anchor="start" color={C.guide} size={11} /></Fit>;
  if (s === 4) return <Fit text="ribcage and pelvis follow their lines"><PoseFigure pose={A} parts={['head', 'rib', 'pel', 'shoulders', 'hips', 'action']} /></Fit>;
  return (
    <g>
      <PoseFigure pose={A} parts={['head', 'rib', 'pel', 'shoulders', 'hips', 'action']} />
      <Marker n={1} x={252} y={36} tx={A.shR[0] + 8} ty={A.shR[1] - 2} />
      <Marker n={2} x={256} y={134} tx={A.hipR[0] + 8} ty={A.hipR[1] + 2} />
      <Marker n={3} x={60} y={98} tx={A.action[3][0] - 4} ty={A.action[3][1] - 2} />
      <Marker n={4} x={60} y={50} tx={A.rib[0] - 22} ty={A.rib[1] - 4} />
    </g>
  );
}

function PlumbPair({ pose, tx, k, show }: { pose: Pose; tx: number; k: number; show: PosePart[] }) {
  return <PoseFigure pose={pose} parts={show} tx={tx} ty={20} k={k} />;
}

/** u6-l3: weight and balance. */
function weightAndBalance(s: Stage): ReactNode {
  const A = POSE_A;
  if (s === 1) return <Fit text="a plumb line from the pit of the neck"><PoseFigure pose={A} parts={BODY} ghost /><PoseFigure pose={A} parts={['plumb']} /></Fit>;
  if (s === 2) return <Fit text="it lands on the foot that carries the weight"><PoseFigure pose={A} parts={[...BODY, 'plumb']} /></Fit>;
  if (s === 3) {
    return (
      <Fit text="the free leg is relaxed and its hip drops">
        <PoseFigure pose={A} parts={[...BODY, 'hips', 'plumb']} />
      </Fit>
    );
  }
  if (s === 4) return <Fit text="same check, new pose"><PoseFigure pose={POSE_B} parts={[...BODY, 'plumb']} /></Fit>;
  const kk = 0.78;
  const a = at(A.weight, kk, -26, 20);
  const bW = at(POSE_B.weight, kk, 112, 20);
  const bKnee = at(POSE_B.knL, kk, 112, 20);
  return (
    <g>
      <PlumbPair pose={A} tx={-26} k={kk} show={[...BODY, 'plumb']} />
      <PlumbPair pose={POSE_B} tx={112} k={kk} show={[...BODY, 'plumb']} />
      <Marker n={1} x={30} y={60} tx={at(A.neck, kk, -26, 20)[0]} ty={at(A.neck, kk, -26, 20)[1] + 40} />
      <Marker n={2} x={44} y={176} tx={a[0]} ty={a[1] - 2} />
      <Marker n={3} x={196} y={140} tx={bKnee[0]} ty={bKnee[1]} />
      <Marker n={4} x={292} y={176} tx={bW[0]} ty={bW[1] - 2} />
    </g>
  );
}

/** u6-l4: build forms over the gesture. */
function buildOverPose(s: Stage): ReactNode {
  const A = POSE_A;
  if (s === 1) return <Fit text="line of action and head circle"><PoseFigure pose={A} parts={['head', 'action']} /></Fit>;
  if (s === 2) return <Fit text="ribcage and pelvis on their tilts"><PoseFigure pose={A} parts={['head', 'rib', 'pel', 'action']} /></Fit>;
  if (s === 3) return <Fit text="cylinders hang from shoulders and hips"><PoseFigure pose={A} parts={['head', 'rib', 'pel', 'arms', 'legs', 'action']} /></Fit>;
  if (s === 4) return <Fit text="joints and a balance line"><PoseFigure pose={A} parts={['head', 'rib', 'pel', 'arms', 'legs', 'joints', 'action', 'plumb']} /></Fit>;
  return (
    <g>
      <PoseFigure pose={A} parts={['head', 'rib', 'pel', 'arms', 'legs', 'joints', 'action']} />
      <Marker n={1} x={252} y={36} tx={A.action[2][0]} ty={A.action[2][1]} />
      <Marker n={2} x={254} y={78} tx={A.rib[0] + 24} ty={A.rib[1] - 4} />
      <Marker n={3} x={256} y={134} tx={A.pel[0] + 20} ty={A.pel[1] + 6} />
      <Marker n={4} x={60} y={140} tx={A.knL[0]} ty={A.knL[1]} />
    </g>
  );
}

export const UNIT6_SCENES: Record<string, (s: Stage) => ReactNode> = {
  'u6-l1': lineOfAction,
  'u6-l2': shouldersAndHips,
  'u6-l3': weightAndBalance,
  'u6-l4': buildOverPose,
};
