import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PrimitiveScene, type CameraState } from './PrimitiveScene';
import { clampRect, type Rect } from './windowBounds';
import { PalmGuard } from './palmGuard';
import type { ReferenceParams } from './params';
import { clampProportions, PROPORTION_KEYS, PROPORTION_RANGES, type ProportionKey, type Proportions } from './figure/proportions';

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

/** Body-proportion sliders for the mannequin. They sit outside the 3D view, so palm rejection never touches them. */
function ProportionPanel({ value, onChange }: { value: Proportions; onChange: (key: ProportionKey, v: number) => void }) {
  return (
    <div
      data-testid="proportion-panel"
      className="absolute inset-x-0 top-11 z-10 grid grid-cols-2 gap-x-4 gap-y-1 bg-card/95 px-4 py-2 text-xs font-semibold text-mist"
    >
      {PROPORTION_KEYS.map((k) => {
        const r = PROPORTION_RANGES[k];
        return (
          <label key={k} className="flex flex-col">
            <span className="flex justify-between">
              {r.label}
              <span className="tabular-nums">{k === 'legs' ? `${Math.round(value[k] * 100)}%` : value[k].toFixed(k === 'heads' ? 1 : 2)}</span>
            </span>
            <input
              type="range"
              aria-label={r.label}
              data-testid={`proportion-${k}`}
              min={r.min}
              max={r.max}
              step={r.step}
              value={value[k]}
              onChange={(e) => onChange(k, Number(e.target.value))}
              className="h-8 w-full accent-snow"
              style={{ touchAction: 'pan-y' }}
            />
          </label>
        );
      })}
    </div>
  );
}

export function ReferenceWindow({
  params: generated,
  initialCamera,
  onCameraChange,
  onParamsChange,
}: {
  params: ReferenceParams;
  /** Called when the person edits the mannequin's proportions, so the session can keep them. */
  onParamsChange?: (p: ReferenceParams) => void;
  /** Angle to open at instead of the generated one, e.g. from a resumed draft. */
  initialCamera?: CameraState | null;
  onCameraChange?: (c: CameraState) => void;
}) {
  const [rect, setRect] = useState<Rect>(initialRect);
  const [panelOpen, setPanelOpen] = useState(false);
  const [edited, setEdited] = useState<{ seed: number; proportions: Proportions } | null>(null);
  // Slider edits apply to the reference they were made on, never to the next one.
  const params = useMemo(
    () => (generated.figure && edited?.seed === generated.seed ? { ...generated, figure: { ...generated.figure, proportions: edited.proportions } } : generated),
    [generated, edited],
  );
  const changeProportion = (key: ProportionKey, v: number) => {
    if (!params.figure) return;
    const proportions = clampProportions({ ...params.figure.proportions, [key]: v });
    setEdited({ seed: params.seed, proportions });
    onParamsChange?.({ ...params, figure: { ...params.figure, proportions } });
  };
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
        className={`flex h-11 shrink-0 cursor-grab items-center justify-center gap-2 bg-card text-sm font-semibold text-mist ${params.figure ? 'px-16' : ''}`}
        style={{ touchAction: 'none' }}
        onPointerDown={begin('move')}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        Reference, drag to move
        {params.figure && (
          <button
            type="button"
            aria-expanded={panelOpen}
            data-testid="proportions-toggle"
            className="absolute right-2 top-1 h-9 rounded-full bg-raised px-3 text-xs font-semibold text-snow"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setPanelOpen((o) => !o)}
          >
            Body
          </button>
        )}
      </div>
      {params.figure && panelOpen && <ProportionPanel value={params.figure.proportions} onChange={changeProportion} />}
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
