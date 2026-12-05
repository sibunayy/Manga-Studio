import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { ReferenceParams, Shape } from './params';
import type { CameraState } from './construction';
import { buildFigure } from './figure/rig';
import type { FigureParams } from './figure/types';

export type { CameraState };

declare global {
  interface Window {
    __refFrames?: number;
    __refCamera?: CameraState;
  }
}

const RAD = Math.PI / 180;

export function sphericalToXYZ(azimuthDeg: number, elevationDeg: number, r: number): [number, number, number] {
  const az = azimuthDeg * RAD, el = elevationDeg * RAD;
  return [r * Math.cos(el) * Math.sin(az), r * Math.sin(el), r * Math.cos(el) * Math.cos(az)];
}

function ShapeMesh({ shape }: { shape: Shape }) {
  const [sx, sy, sz] = shape.size;
  return (
    <mesh position={shape.position} rotation={shape.rotation}>
      {shape.kind === 'box' && <boxGeometry args={[sx, sy, sz]} />}
      {shape.kind === 'sphere' && <sphereGeometry args={[sx / 2, 48, 32]} />}
      {shape.kind === 'cylinder' && <cylinderGeometry args={[sx / 2, sz / 2, sy, 48]} />}
      <meshStandardMaterial color="#B4B2A9" roughness={0.85} metalness={0} />
    </mesh>
  );
}

function FigureMesh({ figure }: { figure: FigureParams }) {
  const model = useMemo(() => buildFigure(figure), [figure]);
  return (
    <>
      {model.parts.map((p) => (
        <ShapeMesh key={p.name} shape={p} />
      ))}
    </>
  );
}

function FrameCounter() {
  useFrame(({ camera }) => {
    window.__refFrames = (window.__refFrames ?? 0) + 1;
    window.__refCamera = cameraFromPosition(camera.position);
  });
  return null;
}

function CameraRig({ params, initial }: { params: ReferenceParams; initial?: CameraState | null }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  // Only a new reference re-aims the camera; later changes to `initial` are the user's own rotation echoing back.
  const start = useRef(initial);
  start.current = initial;
  useEffect(() => {
    const { azimuthDeg, elevationDeg, distance } = start.current ?? params.camera;
    camera.position.set(...sphericalToXYZ(azimuthDeg, elevationDeg, distance));
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [params.camera, camera, invalidate]);
  return null;
}

export function cameraFromPosition(c: { x: number; y: number; z: number }): CameraState {
  const r = Math.hypot(c.x, c.y, c.z);
  return {
    azimuthDeg: ((Math.atan2(c.x, c.z) / RAD) + 360) % 360,
    elevationDeg: Math.asin(c.y / r) / RAD,
    distance: r,
  };
}

/** Report the camera at most once per animation frame, and once more on unmount if a report is pending. */
function useFrameCoalesced(report?: (c: CameraState) => void) {
  const latest = useRef(report);
  latest.current = report;
  const pending = useRef<CameraState | null>(null);
  const raf = useRef(0);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      if (pending.current) latest.current?.(pending.current);
    },
    [],
  );
  return (c: CameraState) => {
    pending.current = c;
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const next = pending.current;
      pending.current = null;
      if (next) latest.current?.(next);
    });
  };
}

export function PrimitiveScene({
  params,
  initialCamera,
  onCameraChange,
}: {
  params: ReferenceParams;
  initialCamera?: CameraState | null;
  onCameraChange?: (c: CameraState) => void;
}) {
  const report = useFrameCoalesced(onCameraChange);
  const lightPos = sphericalToXYZ(params.light.azimuthDeg, params.light.elevationDeg, 10);
  return (
    <>
      <FrameCounter />
      <CameraRig params={params} initial={initialCamera} />
      <ambientLight intensity={0.35} />
      <directionalLight position={lightPos} intensity={2.2} />
      <hemisphereLight args={['#ffffff', '#7A7C86', 0.25]} />
      {params.shapes.map((s, i) => (
        <ShapeMesh key={`${params.seed}-${i}`} shape={s} />
      ))}
      {params.figure && <FigureMesh figure={params.figure} />}
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        onChange={(e) => {
          if (onCameraChange && e) report(cameraFromPosition(e.target.object.position));
        }}
      />
    </>
  );
}
