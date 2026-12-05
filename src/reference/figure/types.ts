import type { Proportions } from './proportions';
import type { Shape, Vec3 } from '../params';

/**
 * Joint angles are Euler XYZ radians in the parent's frame. Limbs hang straight down at zero.
 * The left and right sides use the same convention (positive z swings the limb outward,
 * positive y turns it outward), and the rig mirrors them, so a symmetric pose has equal values.
 * The body faces +Z, its left side is +X.
 */
export interface LimbPose {
  /** Shoulder or hip: x swings forward (negative) or back, z raises sideways, y twists. */
  joint: Vec3;
  /** Elbow or knee flexion in radians, never negative so joints cannot hyperextend. */
  bend: number;
}

export interface Pose {
  /** Pelvis: lean, turn, tilt. */
  root: Vec3;
  /** Waist: how the chest bends and twists over the pelvis. */
  spine: Vec3;
  neck: Vec3;
  head: Vec3;
  armL: LimbPose;
  armR: LimbPose;
  legL: LimbPose;
  legR: LimbPose;
}

export interface FigureParams {
  proportions: Proportions;
  pose: Pose;
  /**
   * Which body builder to use. Only 'procedural' exists. A real asset (a posed MakeHuman or
   * RipplePose mesh) would add another source that returns a FigureModel built from its own skeleton.
   */
  source?: 'procedural';
}

export interface FigurePart extends Shape {
  name: string;
  /** 'form' is a stacked block of the body; 'joint' is a ball drawn at a joint. */
  role: 'form' | 'joint';
}

export interface FigureModel {
  /** Primitives for the 3D view and for Check's construction lines. */
  parts: FigurePart[];
  /**
   * Joint positions in world space, with the figure centred on the origin. Names: pelvis, waist,
   * neck, head, crown, and shoulder/elbow/wrist/tip/hip/knee/ankle/sole with an L or R suffix.
   */
  joints: Record<string, Vec3>;
  /** Pairs of joint names that make up the skeleton, for gesture lines. */
  bones: [string, string][];
}
