import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PrimitiveScene, type CameraState } from './PrimitiveScene';
import { clampRect, type Rect } from './windowBounds';
import { PalmGuard } from './palmGuard';
import type { ReferenceParams } from './params';

const viewport = () => ({ width: window.innerWidth, height: window.innerHeight });

function initialRect(): Rect {
  const size = 260;
  return clampRect({ x: window.innerWidth - size - 16, y: 16, w: size, h: size }, viewport());
}

type Gesture = { kind: 'move' | 'resize'; id: number; startX: number; startY: number; start: Rect };

const POINTER_EVENTS = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const;

/** Keep a resting palm from rotating the reference while the Pencil is drawing. */
function usePalmRejection(view: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const guard = new PalmGuard();
    const onPen = (e: PointerEvent) => {
      if (e.pointerType === 'pen') guard.pen(e.type, performance.now());
    };
    const onView = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !guard.allowTouch(e.type, e.pointerId, performance.now())) e.stopPropagation();
    };
    for (const t of POINTER_EVENTS) {
      if (t !== 'pointermove') window.addEventListener(t, onPen, true);
      el.addEventListener(t, onView, true);
    }
    return () => {
      for (const t of POINTER_EVENTS) {
        window.removeEventListener(t, onPen, true);
        el.removeEventListener(t, onView, true);
      }
    };
  }, [view]);
}

export function ReferenceWindow({
  params,
  initialCamera,
  onCameraChange,
}: {
  params: ReferenceParams;
  /** Angle to open at instead of the generated one, e.g. from a resumed draft. */
  initialCamera?: CameraState | null;
  onCameraChange?: (c: CameraState) => void;
}) {
  const [rect, setRect] = useState<Rect>(initialRect);
  const gesture = useRef<Gesture | null>(null);
  const view = useRef<HTMLDivElement>(null);
  usePalmRejection(view);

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
      className="absolute z-20 flex flex-col overflow-hidden rounded-surface bg-[#ECEDF1] shadow-[0_10px_36px_rgba(0,0,0,0.38),0_0_0_1px_rgba(0,0,0,0.12)]"
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
    >
      <div
        data-testid="reference-bar"
        className="flex h-11 shrink-0 cursor-grab items-center justify-center gap-2 bg-card text-sm font-semibold text-mist"
        style={{ touchAction: 'none' }}
        onPointerDown={begin('move')}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        Reference, drag to move
      </div>
      <div ref={view} data-testid="reference-view" className="relative min-h-0 flex-1" style={{ touchAction: 'none' }}>
        <Canvas frameloop="demand" dpr={[1, 2]} camera={{ fov: 35 }}>
          <PrimitiveScene params={params} initialCamera={initialCamera} onCameraChange={onCameraChange} />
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
          <path d="M30 40 L40 30 M22 40 L40 22" stroke="#8A8C96" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
