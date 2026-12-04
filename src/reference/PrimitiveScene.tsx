import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { ReferenceParams, Shape } from './params';

declare global {
  interface Window {
    __refFrames?: number;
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

function FrameCounter() {
  useFrame(() => {
    window.__refFrames = (window.__refFrames ?? 0) + 1;
  });
  return null;
}

function CameraRig({ params }: { params: ReferenceParams }) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const { azimuthDeg, elevationDeg, distance } = params.camera;
    camera.position.set(...sphericalToXYZ(azimuthDeg, elevationDeg, distance));
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [params, camera, invalidate]);
  return null;
}

export interface CameraState {
  azimuthDeg: number;
  elevationDeg: number;
  distance: number;
}

export function PrimitiveScene({ params, onCameraChange }: { params: ReferenceParams; onCameraChange?: (c: CameraState) => void }) {
  const lightPos = sphericalToXYZ(params.light.azimuthDeg, params.light.elevationDeg, 10);
  return (
    <>
      <FrameCounter />
      <CameraRig params={params} />
      <ambientLight intensity={0.35} />
      <directionalLight position={lightPos} intensity={2.2} />
      <hemisphereLight args={['#ffffff', '#888780', 0.25]} />
      {params.shapes.map((s, i) => (
        <ShapeMesh key={`${params.seed}-${i}`} shape={s} />
      ))}
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        onChange={(e) => {
          if (!onCameraChange || !e) return;
          const c = e.target.object.position;
          const r = c.length();
          onCameraChange({
            azimuthDeg: ((Math.atan2(c.x, c.z) / RAD) + 360) % 360,
            elevationDeg: Math.asin(c.y / r) / RAD,
            distance: r,
          });
        }}
      />
    </>
  );
}
