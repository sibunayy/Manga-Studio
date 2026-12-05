import { rollProportions } from './proportions';
import type { FigureParams, LimbPose, Pose } from './types';
import type { Vec3 } from '../params';

const round = (v: number) => Math.round(v * 1000) / 1000;
const between = (r: () => number, a: number, b: number) => round(a + r() * (b - a));
const vec = (r: () => number, x: [number, number], y: [number, number], z: [number, number]): Vec3 => [between(r, ...x), between(r, ...y), between(r, ...z)];

function arm(r: () => number, x: [number, number], z: [number, number], bend: [number, number]): LimbPose {
  return { joint: vec(r, x, [-0.4, 0.4], z), bend: between(r, ...bend) };
}
function leg(r: () => number, x: [number, number], z: [number, number], bend: [number, number]): LimbPose {
  return { joint: vec(r, x, [-0.2, 0.2], z), bend: between(r, ...bend) };
}

/** A random pose in one of three loose stances. Every angle stays inside what a body can do. */
export function rollPose(r: () => number): Pose {
  const pose: Pose = {
    root: vec(r, [-0.05, 0.1], [-0.5, 0.5], [-0.08, 0.08]),
    spine: vec(r, [-0.1, 0.25], [-0.3, 0.3], [-0.12, 0.12]),
    neck: vec(r, [-0.2, 0.3], [-0.5, 0.5], [-0.15, 0.15]),
    head: vec(r, [-0.15, 0.2], [-0.4, 0.4], [-0.1, 0.1]),
    armL: arm(r, [-0.4, 0.2], [0.08, 0.4], [0.05, 0.9]),
    armR: arm(r, [-0.4, 0.2], [0.08, 0.4], [0.05, 0.9]),
    legL: leg(r, [-0.25, 0.1], [0.02, 0.15], [0, 0.25]),
    legR: leg(r, [-0.25, 0.1], [0.02, 0.15], [0, 0.25]),
  };
  const flip = r() < 0.5;
  const stance = Math.floor(r() * 3);
  if (stance === 1) {
    // Mid-stride: opposite arm and leg swing together.
    const swing = between(r, 0.35, 0.7);
    pose.armL = { joint: [-swing, 0, between(r, 0.1, 0.25)], bend: between(r, 0.3, 1) };
    pose.armR = { joint: [swing * 0.6, 0, between(r, 0.1, 0.25)], bend: between(r, 0.2, 0.7) };
    pose.legL = leg(r, [0.15, 0.35], [0.02, 0.1], [0.3, 0.9]);
    pose.legR = leg(r, [-0.7, -0.4], [0.02, 0.1], [0.05, 0.3]);
  } else if (stance === 2) {
    // Reaching with one arm, feet apart.
    pose.armL = arm(r, [-2.6, -1.3], [0.1, 0.6], [0, 0.4]);
    pose.legL = leg(r, [-0.3, 0.1], [0.2, 0.45], [0.1, 0.5]);
    pose.legR = leg(r, [-0.3, 0.1], [0.2, 0.45], [0.1, 0.5]);
  }
  if (flip) [pose.armL, pose.armR, pose.legL, pose.legR] = [pose.armR, pose.armL, pose.legR, pose.legL];
  return pose;
}

export function rollFigure(r: () => number): FigureParams {
  return { proportions: rollProportions(r), pose: rollPose(r), source: 'procedural' };
}

/** Every angle in a pose, flattened, so two poses can be compared. */
export function poseVector(p: Pose): number[] {
  return [p.root, p.spine, p.neck, p.head, p.armL.joint, p.armR.joint, p.legL.joint, p.legR.joint].flat().concat(p.armL.bend, p.armR.bend, p.legL.bend, p.legR.bend);
}

export function poseDistance(a: Pose, b: Pose): number {
  const va = poseVector(a), vb = poseVector(b);
  return va.reduce((sum, v, i) => sum + Math.abs(v - vb[i]), 0);
}

export const REST_POSE: Pose = {
  root: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  armL: { joint: [0, 0, 0.15], bend: 0 }, armR: { joint: [0, 0, 0.15], bend: 0 },
  legL: { joint: [0, 0, 0.03], bend: 0 }, legR: { joint: [0, 0, 0.03], bend: 0 },
};
