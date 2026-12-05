import { Euler, Quaternion, Vector3 } from 'three';
import type { Vec3 } from '../params';
import type { FigureModel, FigureParams, FigurePart, LimbPose } from './types';

/** World height of the figure, floor to crown, whatever the proportions. */
export const FIGURE_HEIGHT = 3;

interface Frame {
  p: Vector3;
  q: Quaternion;
}

const UP = new Vector3(0, 1, 0);
const euler = (x: number, y: number, z: number) => new Quaternion().setFromEuler(new Euler(x, y, z, 'XYZ'));
const eulerOf = (q: Quaternion): Vec3 => {
  const e = new Euler().setFromQuaternion(q, 'XYZ');
  return [e.x, e.y, e.z];
};

/** A frame at `offset` in `parent`, turned by the joint rotation `q`. */
function child(parent: Frame, offset: Vector3, q: Quaternion): Frame {
  return { p: parent.p.clone().add(offset.clone().applyQuaternion(parent.q)), q: parent.q.clone().multiply(q) };
}

const at = (f: Frame, x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(f.q).add(f.p);
const tuple = (v: Vector3): Vec3 => [v.x, v.y, v.z];

/** A joint's rotation, mirrored for the right side so both sides share one convention. */
function limbQ(l: LimbPose, side: 1 | -1) {
  return euler(l.joint[0], side * l.joint[1], side * l.joint[2]);
}

export function buildFigure(fig: FigureParams): FigureModel {
  const { heads, legs, shoulders, build } = fig.proportions;
  const { pose } = fig;
  const H = FIGURE_HEIGHT;
  const hh = H / heads;
  const hipY = legs * H;
  const ankleH = 0.14 * hh;
  const thigh = (hipY - ankleH) / 2;
  const shin = thigh;
  const neckLen = 0.35 * hh;
  const S = H - hipY - hh - neckLen;
  const shoulderW = shoulders * hh;
  const hipHalf = 0.2 * shoulderW + 0.08 * hh;
  const upperArm = 1.2 * hh;
  const forearm = 1.05 * hh;
  const handLen = 0.7 * hh;
  const shoulderY = 0.7 * S - 0.2 * hh;

  const pelvis: Frame = { p: new Vector3(0, hipY, 0), q: euler(...pose.root) };
  const waist = child(pelvis, new Vector3(0, 0.3 * S, 0), euler(...pose.spine));
  const neck = child(waist, new Vector3(0, 0.7 * S, 0), euler(...pose.neck));
  const head = child(neck, new Vector3(0, neckLen, 0), euler(...pose.head));

  const parts: FigurePart[] = [];
  const joints: Record<string, Vec3> = {};
  const bones: [string, string][] = [];
  const joint = (name: string, p: Vector3) => {
    joints[name] = tuple(p);
  };
  const box = (name: string, f: Frame, centre: Vec3, size: Vec3) =>
    parts.push({ name, role: 'form', kind: 'box', size, position: tuple(at(f, ...centre)), rotation: eulerOf(f.q) });
  const ball = (name: string, p: Vector3, d: number) =>
    parts.push({ name, role: 'joint', kind: 'sphere', size: [d, d, d], position: tuple(p), rotation: [0, 0, 0] });
  const cylinder = (name: string, a: Vector3, b: Vector3, r: number) => {
    const dir = b.clone().sub(a);
    const len = dir.length();
    parts.push({
      name,
      role: 'form',
      kind: 'cylinder',
      size: [2 * r, len, 2 * r],
      position: tuple(a.clone().add(b).multiplyScalar(0.5)),
      rotation: eulerOf(new Quaternion().setFromUnitVectors(UP, dir.divideScalar(len || 1))),
    });
  };

  // Trunk
  box('pelvis', pelvis, [0, 0.25 * hh, 0], [2 * hipHalf + 0.2 * hh, 0.7 * hh, 0.55 * hh * build]);
  cylinder('abdomen', at(pelvis, 0, 0.3 * hh, 0), at(waist, 0, 0.15 * S, 0), 0.3 * hh * build);
  box('chest', waist, [0, 0.375 * S, 0], [shoulderW - 0.1 * hh, 0.65 * S, 0.62 * hh * build]);
  cylinder('neck', neck.p, head.p, 0.14 * hh * build);
  parts.push({
    name: 'head',
    role: 'form',
    kind: 'sphere',
    size: [0.92 * hh, 0.92 * hh, 0.92 * hh],
    position: tuple(at(head, 0, 0.52 * hh, 0)),
    rotation: eulerOf(head.q),
  });
  // A block on the front of the skull so the way the figure faces is never in doubt.
  box('face', head, [0, 0.22 * hh, 0.18 * hh], [0.55 * hh, 0.45 * hh, 0.5 * hh]);

  joint('pelvis', pelvis.p);
  joint('waist', waist.p);
  joint('neck', neck.p);
  joint('head', head.p);
  joint('crown', at(head, 0, hh, 0));
  bones.push(['pelvis', 'waist'], ['waist', 'neck'], ['neck', 'head'], ['head', 'crown']);

  for (const [side, sign, arm, leg] of [['L', 1, pose.armL, pose.legL], ['R', -1, pose.armR, pose.legR]] as const) {
    const shoulder = child(waist, new Vector3(sign * shoulderW / 2, shoulderY, 0), limbQ(arm, sign));
    const elbow = child(shoulder, new Vector3(0, -upperArm, 0), euler(-arm.bend, 0, 0));
    const wrist = child(elbow, new Vector3(0, -forearm, 0), new Quaternion());
    const ur = 0.15 * hh * build;
    ball(`shoulder${side}`, shoulder.p, 2.4 * ur);
    ball(`elbow${side}`, elbow.p, 2.1 * ur);
    cylinder(`upperArm${side}`, shoulder.p, elbow.p, ur);
    cylinder(`forearm${side}`, elbow.p, wrist.p, 0.8 * ur);
    box(`hand${side}`, wrist, [0, -handLen / 2, 0], [0.34 * hh, handLen, 0.16 * hh]);
    joint(`shoulder${side}`, shoulder.p);
    joint(`elbow${side}`, elbow.p);
    joint(`wrist${side}`, wrist.p);
    joint(`tip${side}`, at(wrist, 0, -handLen, 0));
    bones.push(['neck', `shoulder${side}`], [`shoulder${side}`, `elbow${side}`], [`elbow${side}`, `wrist${side}`], [`wrist${side}`, `tip${side}`]);

    const hip = child(pelvis, new Vector3(sign * hipHalf, 0, 0), limbQ(leg, sign));
    const knee = child(hip, new Vector3(0, -thigh, 0), euler(leg.bend, 0, 0));
    const lowerLeg = child(knee, new Vector3(0, -shin, 0), new Quaternion());
    // Feet stay level with the pelvis however the legs bend.
    const ankle: Frame = { p: lowerLeg.p, q: pelvis.q.clone() };
    const tr = 0.22 * hh * build;
    ball(`hip${side}`, hip.p, 2.2 * tr);
    ball(`knee${side}`, knee.p, 2 * 0.7 * tr * 1.15);
    cylinder(`thigh${side}`, hip.p, knee.p, tr);
    cylinder(`shin${side}`, knee.p, ankle.p, 0.68 * tr);
    box(`foot${side}`, ankle, [0, -ankleH / 2, 0.3 * hh], [0.38 * hh, ankleH, 0.95 * hh]);
    joint(`hip${side}`, hip.p);
    joint(`knee${side}`, knee.p);
    joint(`ankle${side}`, ankle.p);
    joint(`sole${side}`, at(ankle, 0, -ankleH, 0));
    bones.push(['pelvis', `hip${side}`], [`hip${side}`, `knee${side}`], [`knee${side}`, `ankle${side}`], [`ankle${side}`, `sole${side}`]);
  }

  // Centre the whole figure on the origin, where the camera looks.
  const pts = Object.values(joints);
  const lo = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])));
  const hi = [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])));
  const shift: Vec3 = [-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -(lo[2] + hi[2]) / 2];
  const move = (v: Vec3): Vec3 => [v[0] + shift[0], v[1] + shift[1], v[2] + shift[2]];
  for (const k of Object.keys(joints)) joints[k] = move(joints[k]);
  for (const p of parts) p.position = move(p.position);
  return { parts, joints, bones };
}
