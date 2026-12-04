import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { shouldDraw } from './inputFilter';
import { widthFor, type Point, type Stroke } from './strokes';

export interface DrawingCanvasHandle {
  /** PNG of the strokes without ghosts. With maxSide, scaled down so the longer side is at most maxSide pixels. */
  toPng(maxSide?: number): Promise<Blob>;
}

interface Props {
  strokes: Stroke[];
  onStrokesChange: (s: Stroke[]) => void;
  tool?: 'pencil' | 'eraser';
  ghostLayers?: Stroke[][];
  baseWidth?: number;
  /** Width in px and opacity stamped onto each new stroke. Without it strokes use baseWidth and full opacity. */
  brush?: { size: number; opacity: number };
  className?: string;
}

const INK = '#17181B';
const DEV_MOUSE = import.meta.env.DEV;
const NO_GHOSTS: Stroke[][] = [];

let scratch: HTMLCanvasElement | null = null;

/** A stroke below full opacity is drawn solid on a scratch layer, then laid on with its alpha, so overlaps inside one stroke don't darken. */
function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, scale: number, base: number) {
  const a = s.opacity ?? 1;
  if (a >= 1) return paintStroke(ctx, s, scale, base, false);
  const cv = ctx.canvas;
  scratch ??= document.createElement('canvas');
  if (scratch.width !== cv.width || scratch.height !== cv.height) {
    scratch.width = cv.width;
    scratch.height = cv.height;
  }
  const sc = scratch.getContext('2d')!;
  sc.setTransform(1, 0, 0, 1, 0, 0);
  sc.clearRect(0, 0, scratch.width, scratch.height);
  sc.setTransform(ctx.getTransform());
  paintStroke(sc, s, scale, base, true);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha *= a;
  ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
  ctx.drawImage(scratch, 0, 0);
  ctx.restore();
}

function paintStroke(ctx: CanvasRenderingContext2D, s: Stroke, scale: number, defaultBase: number, solid: boolean) {
  const base = s.width ?? defaultBase;
  ctx.globalCompositeOperation = s.tool === 'eraser' && !solid ? 'destination-out' : 'source-over';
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

/**
 * Page units are multiples of the canvas's shorter side. When the canvas changes shape (rotation),
 * the drawing shrinks just enough that every stroke stays visible, instead of being cropped.
 */
function fitScale(width: number, height: number, layers: Stroke[][]): number {
  let maxX = 0, maxY = 0;
  for (const layer of layers) for (const s of layer) for (const p of s.points) {
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  let scale = Math.min(width, height) || 1;
  if (maxX > 0) scale = Math.min(scale, width / maxX);
  if (maxY > 0) scale = Math.min(scale, height / maxY);
  return scale;
}

function layerCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export const DrawingCanvas = forwardRef<DrawingCanvasHandle, Props>(function DrawingCanvas(
  { strokes, onStrokesChange, tool = 'pencil', ghostLayers = NO_GHOSTS, baseWidth = 2.5, brush, className },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useRef<{ id: number; stroke: Stroke } | null>(null);
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;
  const scaleRef = useRef(1);
  const strokeLayer = useRef<HTMLCanvasElement | null>(null);
  const ghostLayer = useRef<HTMLCanvasElement | null>(null);
  const frame = useRef(0);

  /** Paint the cached layers plus the active stroke. Cheap: only the active stroke is re-stroked. */
  const compose = useCallback((withGhosts = true) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    if (withGhosts && ghostLayer.current) ctx.drawImage(ghostLayer.current, 0, 0);
    if (strokeLayer.current) ctx.drawImage(strokeLayer.current, 0, 0);
    if (active.current) {
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStroke(ctx, active.current.stroke, scaleRef.current, baseWidth);
    }
  }, [baseWidth]);

  /** Rebuild the cached layers: after a stroke is committed, ghosts change, or the canvas resizes. */
  const rebuild = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    scaleRef.current = fitScale(r.width, r.height, [strokesRef.current, ...ghostLayers]);
    c.dataset.scale = String(scaleRef.current);
    const paint = (layer: HTMLCanvasElement, list: Stroke[][], alpha: number) => {
      const ctx = layer.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, layer.width, layer.height);
      ctx.globalAlpha = alpha;
      for (const l of list) for (const s of l) drawStroke(ctx, s, scaleRef.current, baseWidth);
      ctx.globalAlpha = 1;
    };
    strokeLayer.current = layerCanvas(c.width, c.height);
    ghostLayer.current = layerCanvas(c.width, c.height);
    paint(ghostLayer.current, ghostLayers, 0.2);
    paint(strokeLayer.current, [strokesRef.current], 1);
    compose();
  }, [ghostLayers, baseWidth, compose]);

  const resize = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(r.width * dpr);
    c.height = Math.round(r.height * dpr);
    rebuild();
  }, [rebuild]);

  useEffect(() => {
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvasRef.current!);
    return () => ro.disconnect();
  }, [resize]);

  useEffect(() => rebuild(), [strokes, rebuild]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useImperativeHandle(ref, () => ({
    toPng: (maxSide?: number) =>
      new Promise<Blob>((resolve, reject) => {
        const c = canvasRef.current!;
        compose(false);
        let src: HTMLCanvasElement = c;
        if (maxSide && Math.max(c.width, c.height) > maxSide) {
          const k = maxSide / Math.max(c.width, c.height);
          src = layerCanvas(Math.round(c.width * k), Math.round(c.height * k));
          src.getContext('2d')!.drawImage(c, 0, 0, src.width, src.height);
        }
        src.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
        compose(true);
      }),
  }));

  const toPoint = (e: PointerEvent): Point => {
    const r = canvasRef.current!.getBoundingClientRect();
    const s = scaleRef.current;
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s, p: e.pressure || 0.5, t: e.timeStamp };
  };

  const schedule = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      compose();
    });
  };

  const onDown = (e: React.PointerEvent) => {
    if (!shouldDraw(e, DEV_MOUSE)) return;
    if (active.current) {
      if (active.current.id === e.pointerId) return;
      active.current = null; // a pen-down with a new id means the old stroke lost its pointer-up
    }
    e.preventDefault();
    try {
      canvasRef.current!.setPointerCapture(e.pointerId);
    } catch {
      /* pointer may already be gone; capture is best effort */
    }
    const stroke: Stroke = { tool, points: [toPoint(e.nativeEvent)] };
    if (brush) {
      stroke.width = brush.size;
      stroke.opacity = brush.opacity;
    }
    active.current = { id: e.pointerId, stroke };
    schedule();
  };

  const onMove = (e: React.PointerEvent) => {
    const a = active.current;
    if (!a || e.pointerId !== a.id) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [e.nativeEvent]) a.stroke.points.push(toPoint(ev));
    schedule();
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
      onLostPointerCapture={onUp}
    />
  );
});
