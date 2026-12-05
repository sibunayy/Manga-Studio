import { Euler, PerspectiveCamera, Vector3 } from 'three';
import type { ReferenceParams, Shape } from './params';
import { buildFigure } from './figure/rig';
import type { FigureParams } from './figure/types';

export type Polyline = [number, number][];

export interface CameraState {
  azimuthDeg: number;
  elevationDeg: number;
  distance: number;
}

const RAD = Math.PI / 180;
const SEGMENTS = 48;

function sph(az: number, el: number, r: number): Vector3 {
  return new Vector3(r * Math.cos(el * RAD) * Math.sin(az * RAD), r * Math.sin(el * RAD), r * Math.cos(el * RAD) * Math.cos(az * RAD));
}

function makeCamera(c: CameraState): PerspectiveCamera {
  const cam = new PerspectiveCamera(35, 1, 0.1, 100);
  cam.position.copy(sph(c.azimuthDeg, c.elevationDeg, c.distance));
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  return cam;
}

/** Circle of radius r around centre, in the plane with normal n. */
function circle(centre: Vector3, n: Vector3, r: number): Vector3[] {
  const u = new Vector3().crossVectors(n, Math.abs(n.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)).normalize();
  const v = new Vector3().crossVectors(n, u).normalize();
  return Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const a = (i / SEGMENTS) * Math.PI * 2;
    return centre.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r);
  });
}

function shapeLines(s: Shape, cam: PerspectiveCamera, light: Vector3 | null): Vector3[][] {
  const rot = new Euler(...s.rotation);
  const pos = new Vector3(...s.position);
  const local = (x: number, y: number, z: number) => new Vector3(x, y, z).applyEuler(rot).add(pos);
  const axis = (x: number, y: number, z: number) => new Vector3(x, y, z).applyEuler(rot).normalize();
  const toCam = cam.position.clone().sub(pos).normalize();

  if (s.kind === 'box') {
    const [hx, hy, hz] = s.size.map((v) => v / 2);
    const c = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => local(x * hx, y * hy, z * hz))));
    const edges: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    return edges.map(([a, b]) => [c[a], c[b]]);
  }

  if (s.kind === 'sphere') {
    const r = s.size[0] / 2;
    const lines = [circle(pos, toCam, r), circle(pos, axis(0, 1, 0), r), circle(pos, axis(1, 0, 0), r)];
    if (light) {
      lines.push([pos.clone(), pos.clone().addScaledVector(light, r * 1.8)]);
      lines.push(circle(pos, light, r));
    }
    return lines;
  }

  // cylinder
  const r = s.size[0] / 2, h = s.size[1] / 2;
  const up = axis(0, 1, 0);
  const top = pos.clone().addScaledVector(up, h), bottom = pos.clone().addScaledVector(up, -h);
  const side = new Vector3().crossVectors(up, toCam).normalize().multiplyScalar(r);
  return [
    circle(top, up, r),
    circle(bottom, up, r),
    [top.clone().add(side), bottom.clone().add(side)],
    [top.clone().sub(side), bottom.clone().sub(side)],
  ];
}

/**
 * Construction for the mannequin: every stacked form, a gesture line through the skeleton, and
 * for joint balls only their outline, so the overlay reads as a drawing guide and not a wireframe.
 */
function figureLines(fig: FigureParams, cam: PerspectiveCamera, light: Vector3 | null): Vector3[][] {
  const model = buildFigure(fig);
  const lines = model.parts.flatMap((part) => {
    if (part.role === 'form') {
      // Only the head carries a light line: shading a ball at every joint would bury the drawing.
      return shapeLines(part, cam, part.name === 'head' ? light : null);
    }
    const centre = new Vector3(...part.position);
    return [circle(centre, cam.position.clone().sub(centre).normalize(), part.size[0] / 2)];
  });
  const gesture = model.bones.map(([a, b]) => [new Vector3(...model.joints[a]), new Vector3(...model.joints[b])]);
  return [...lines, ...gesture];
}

export function constructionLines(params: ReferenceParams, opts: { light?: boolean; camera?: CameraState } = {}): Polyline[] {
  const cam = makeCamera(opts.camera ?? params.camera);
  const light = opts.light ? sph(params.light.azimuthDeg, params.light.elevationDeg, 1).normalize() : null;
  const raw = params.figure ? figureLines(params.figure, cam, light) : params.shapes.flatMap((s) => shapeLines(s, cam, light));
  return raw.map((line) =>
    line.map((p) => {
      const v = p.clone().project(cam);
      return [v.x, -v.y] as [number, number];
    }),
  );
}
