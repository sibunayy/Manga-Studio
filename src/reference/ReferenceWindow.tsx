import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PrimitiveScene, type CameraState } from './PrimitiveScene';
import { clampRect, type Rect } from './windowBounds';
import type { ReferenceParams } from './params';

const viewport = () => ({ width: window.innerWidth, height: window.innerHeight });

function initialRect(): Rect {
  const size = 260;
  return clampRect({ x: window.innerWidth - size - 16, y: 16, w: size, h: size }, viewport());
}

type Gesture = { kind: 'move' | 'resize'; id: number; startX: number; startY: number; start: Rect };

export function ReferenceWindow({ params, onCameraChange }: { params: ReferenceParams; onCameraChange?: (c: CameraState) => void }) {
  const [rect, setRect] = useState<Rect>(initialRect);
  const gesture = useRef<Gesture | null>(null);

  useEffect(() => {
    const onResize = () => setRect((r) => clampRect(r, viewport()));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const begin = (kind: Gesture['kind']) => (e: React.PointerEvent) => {
    e.stopPropagation();
    gesture.current = { kind, id: e.pointerId, startX: e.clientX, startY: e.clientY, start: rect };
  };
  const move = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.startX, dy = e.clientY - g.startY;
    const next = g.kind === 'move'
      ? { ...g.start, x: g.start.x + dx, y: g.start.y + dy }
      : { ...g.start, w: g.start.w + dx, h: g.start.h + dy };
    setRect(clampRect(next, viewport()));
  };
  const end = (e: React.PointerEvent) => {
    if (gesture.current?.id === e.pointerId) gesture.current = null;
  };

  return (
    <div
      data-testid="reference-window"
      data-seed={params.seed}
      className="absolute z-20 flex flex-col overflow-hidden border-[3px] border-sumi bg-panel shadow-[0_0_0_4px_rgba(244,246,249,0.9)]"
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
    >
      <div
        data-testid="reference-bar"
        className="flex h-11 shrink-0 cursor-grab items-center justify-center gap-3 border-b-[3px] border-sumi bg-tone text-sm font-bold text-sumi"
        style={{ touchAction: 'none' }}
        onPointerDown={begin('move')}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        Reference, drag to move
      </div>
      <div data-testid="reference-view" className="relative min-h-0 flex-1" style={{ touchAction: 'none' }}>
        <Canvas frameloop="demand" dpr={[1, 2]} camera={{ fov: 35 }}>
          <PrimitiveScene params={params} onCameraChange={onCameraChange} />
        </Canvas>
      </div>
      <div
        aria-label="Resize reference"
        role="button"
        className="absolute bottom-0 right-0 h-11 w-11"
        style={{ touchAction: 'none' }}
        onPointerDown={begin('resize')}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <svg viewBox="0 0 44 44" className="h-full w-full" aria-hidden="true">
          <path d="M30 40 L40 30 M22 40 L40 22" stroke="#14151A" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
