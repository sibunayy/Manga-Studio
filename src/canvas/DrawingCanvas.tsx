import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { shouldDraw } from './inputFilter';
import { widthFor, type Point, type Stroke } from './strokes';

export interface DrawingCanvasHandle {
  toPng(): Promise<Blob>;
}

interface Props {
  strokes: Stroke[];
  onStrokesChange: (s: Stroke[]) => void;
  tool?: 'pencil' | 'eraser';
  ghostLayers?: Stroke[][];
  baseWidth?: number;
  className?: string;
}

const INK = '#2C2C2A';
const DEV_MOUSE = import.meta.env.DEV;

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, scale: number, base: number) {
  ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pts = s.points;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x * scale, pts[0].y * scale, widthFor(pts[0].p, base) / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    ctx.lineWidth = widthFor((a.p + b.p) / 2, s.tool === 'eraser' ? base * 6 : base);
    ctx.beginPath();
    ctx.moveTo(a.x * scale, a.y * scale);
    ctx.lineTo(b.x * scale, b.y * scale);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}

export const DrawingCanvas = forwardRef<DrawingCanvasHandle, Props>(function DrawingCanvas(
  { strokes, onStrokesChange, tool = 'pencil', ghostLayers = [], baseWidth = 2.5, className },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useRef<{ id: number; stroke: Stroke } | null>(null);
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;

  const scale = () => {
    const r = canvasRef.current!.getBoundingClientRect();
    return Math.min(r.width, r.height) || 1;
  };

  const redraw = useCallback((withGhosts = true) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    const s = scale();
    ctx.globalAlpha = 0.2;
    if (withGhosts) for (const layer of ghostLayers) for (const st of layer) drawStroke(ctx, st, s, baseWidth);
    ctx.globalAlpha = 1;
    for (const st of strokesRef.current) drawStroke(ctx, st, s, baseWidth);
    if (active.current) drawStroke(ctx, active.current.stroke, s, baseWidth);
  }, [ghostLayers, baseWidth]);

  const resize = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(r.width * dpr);
    c.height = Math.round(r.height * dpr);
    redraw();
  }, [redraw]);

  useEffect(() => {
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvasRef.current!);
    return () => ro.disconnect();
  }, [resize]);

  useEffect(() => redraw(), [strokes, redraw]);

  useImperativeHandle(ref, () => ({
    toPng: () =>
      new Promise<Blob>((resolve, reject) => {
        redraw(false);
        canvasRef.current!.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
        redraw(true);
      }),
  }));

  const toPoint = (e: PointerEvent): Point => {
    const r = canvasRef.current!.getBoundingClientRect();
    const s = scale();
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s, p: e.pressure || 0.5, t: e.timeStamp };
  };

  const onDown = (e: React.PointerEvent) => {
    if (!shouldDraw(e, DEV_MOUSE) || active.current) return;
    e.preventDefault();
    try {
      canvasRef.current!.setPointerCapture(e.pointerId);
    } catch {
      /* pointer may already be gone; capture is best effort */
    }
    active.current = { id: e.pointerId, stroke: { tool, points: [toPoint(e.nativeEvent)] } };
  };

  const onMove = (e: React.PointerEvent) => {
    const a = active.current;
    if (!a || e.pointerId !== a.id) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [e.nativeEvent]) a.stroke.points.push(toPoint(ev));
    redraw();
  };

  const onUp = (e: React.PointerEvent) => {
    const a = active.current;
    if (!a || e.pointerId !== a.id) return;
    active.current = null;
    onStrokesChange([...strokesRef.current, a.stroke]);
  };

  return (
    <canvas
      ref={canvasRef}
      data-testid="drawing-canvas"
      className={className ?? 'block h-full w-full'}
      style={{ touchAction: 'none' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    />
  );
});
