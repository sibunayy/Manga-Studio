import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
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
  /** Two-finger tap. */
  onUndo?: () => void;
  /** Three-finger tap. */
  onRedo?: () => void;
  /** Overlays that pan, twist and zoom with the page. */
  children?: React.ReactNode;
}

interface View { x: number; y: number; rot: number; zoom: number }
const IDENTITY: View = { x: 0, y: 0, rot: 0, zoom: 1 };
const TAP_MS = 280;
const TAP_SLOP = 12;
/** A touch tap this soon after the Pencil lifts is a resting hand, not an undo or redo. */
const PEN_QUIET_MS = 400;

/** Strokes are always pure black and the page always natural white, whatever the system appearance. */
export const INK = '#000000';
export const PAPER = '#F8F6F1';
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

function layerCanvas(w: number, h: number, reuse?: HTMLCanvasElement | null): HTMLCanvasElement {
  const c = reuse ?? document.createElement('canvas');
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  return c;
}

/** Free a canvas's backing store now. iPad Safari caps total canvas memory and only frees it lazily. */
function release(c: HTMLCanvasElement) {
  c.width = 0;
  c.height = 0;
}

export const DrawingCanvas = forwardRef<DrawingCanvasHandle, Props>(function DrawingCanvas(
  { strokes, onStrokesChange, tool = 'pencil', ghostLayers = NO_GHOSTS, baseWidth = 2.5, brush, className, onUndo, onRedo, children },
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
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(IDENTITY);
  const viewRef = useRef(view);
  viewRef.current = view;
  const touches = useRef(new Map<number, { x: number; y: number; x0: number; y0: number }>());
  const gesture = useRef<{ start: number; max: number; moved: boolean; pen: boolean; base: View; a0: number; d0: number; c0: { x: number; y: number } } | null>(null);
  const penUpAt = useRef(-Infinity);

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
    const r = { width: c.offsetWidth, height: c.offsetHeight };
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
    // Reuse the layers: allocating two full-size canvases per stroke exhausted iPad Safari's canvas memory.
    strokeLayer.current = layerCanvas(c.width, c.height, strokeLayer.current);
    ghostLayer.current = layerCanvas(c.width, c.height, ghostLayer.current);
    paint(ghostLayer.current, ghostLayers, 0.2);
    paint(strokeLayer.current, [strokesRef.current], 1);
    compose();
  }, [ghostLayers, baseWidth, compose]);

  const resize = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const r = { width: c.offsetWidth, height: c.offsetHeight };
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
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      for (const l of [strokeLayer.current, ghostLayer.current]) if (l) release(l);
      strokeLayer.current = ghostLayer.current = null;
    },
    [],
  );

  useImperativeHandle(ref, () => ({
    toPng: (maxSide?: number) =>
      new Promise<Blob>((resolve, reject) => {
        const c = canvasRef.current!;
        compose(false);
        // Saved drawings carry the paper, so they read as black on natural white anywhere they are shown.
        const k = maxSide && Math.max(c.width, c.height) > maxSide ? maxSide / Math.max(c.width, c.height) : 1;
        const out = layerCanvas(Math.round(c.width * k), Math.round(c.height * k));
        const octx = out.getContext('2d')!;
        octx.fillStyle = PAPER;
        octx.fillRect(0, 0, out.width, out.height);
        octx.drawImage(c, 0, 0, out.width, out.height);
        compose(true);
        out.toBlob((b) => {
          release(out);
          if (b) resolve(b);
          else reject(new Error('toBlob failed'));
        }, 'image/png');
      }),
  }));

  /** Screen point to page point: undo the view's pan, rotation and zoom, then the page scale. */
  const toPoint = (e: PointerEvent): Point => {
    const r = wrapRef.current!.getBoundingClientRect();
    const v = viewRef.current;
    const dx = e.clientX - r.left - v.x;
    const dy = e.clientY - r.top - v.y;
    const c = Math.cos(-v.rot), sn = Math.sin(-v.rot);
    const lx = (dx * c - dy * sn) / v.zoom;
    const ly = (dx * sn + dy * c) / v.zoom;
    const s = scaleRef.current;
    return { x: lx / s, y: ly / s, p: e.pressure || 0.5, t: e.timeStamp };
  };

  const pair = () => {
    const [a, b] = [...touches.current.values()];
    return { c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d: Math.hypot(b.x - a.x, b.y - a.y) || 1, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  };

  const touchDown = (e: React.PointerEvent) => {
    const r = wrapRef.current!.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    touches.current.set(e.pointerId, { x, y, x0: x, y0: y });
    try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* best effort */ }
    const n = touches.current.size;
    if (!gesture.current) {
      const pen = !!active.current || e.timeStamp - penUpAt.current < PEN_QUIET_MS;
      gesture.current = { start: e.timeStamp, max: n, moved: false, pen, base: viewRef.current, a0: 0, d0: 1, c0: { x, y } };
    }
    gesture.current.max = Math.max(gesture.current.max, n);
    if (n === 2) {
      const p = pair();
      Object.assign(gesture.current, { base: viewRef.current, a0: p.ang, d0: p.d, c0: p.c });
    }
  };

  const touchMove = (e: React.PointerEvent) => {
    const t = touches.current.get(e.pointerId);
    const g = gesture.current;
    if (!t || !g) return;
    const r = wrapRef.current!.getBoundingClientRect();
    t.x = e.clientX - r.left;
    t.y = e.clientY - r.top;
    if (Math.hypot(t.x - t.x0, t.y - t.y0) > TAP_SLOP) g.moved = true;
    if (touches.current.size !== 2 || g.max > 2 || g.pen || active.current) return;
    const p = pair();
    const b = g.base;
    const zoom = Math.min(6, Math.max(0.3, b.zoom * (p.d / g.d0)));
    const rot = b.rot + (p.ang - g.a0);
    // keep the page point that was under the starting midpoint under the current midpoint
    const k = zoom / b.zoom, dr = rot - b.rot, c = Math.cos(dr), sn = Math.sin(dr);
    const ox = g.c0.x - b.x, oy = g.c0.y - b.y;
    setView({ zoom, rot, x: p.c.x - (ox * c - oy * sn) * k, y: p.c.y - (ox * sn + oy * c) * k });
  };

  const touchUp = (e: React.PointerEvent) => {
    if (!touches.current.delete(e.pointerId)) return;
    const g = gesture.current;
    if (touches.current.size === 2 && g) {
      const p = pair();
      Object.assign(g, { base: viewRef.current, a0: p.ang, d0: p.d, c0: p.c });
    }
    if (touches.current.size > 0 || !g) return;
    gesture.current = null;
    if (g.moved || g.pen || e.timeStamp - g.start > TAP_MS) return;
    if (g.max === 2) onUndo?.();
    else if (g.max === 3) onRedo?.();
  };

  const schedule = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      compose();
    });
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return touchDown(e);
    if (!shouldDraw(e, DEV_MOUSE)) return;
    if (gesture.current) gesture.current.pen = true;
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
    if (e.pointerType === 'touch') return touchMove(e);
    const a = active.current;
    if (!a || e.pointerId !== a.id) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [e.nativeEvent]) a.stroke.points.push(toPoint(ev));
    schedule();
  };

  const onUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return touchUp(e);
    const a = active.current;
    if (!a || e.pointerId !== a.id) return;
    active.current = null;
    penUpAt.current = e.timeStamp;
    onStrokesChange([...strokesRef.current, a.stroke]);
  };

  const moved = view !== IDENTITY;
  return (
    <div
      ref={wrapRef}
      data-testid="canvas-viewport"
      data-view={`${view.x.toFixed(1)},${view.y.toFixed(1)},${view.rot.toFixed(3)},${view.zoom.toFixed(3)}`}
      className={`relative overflow-hidden ${className ?? 'h-full w-full'}`}
      style={{ touchAction: 'none' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onLostPointerCapture={onUp}
    >
      <div className="relative h-full w-full" style={{ transformOrigin: '0 0', transform: `translate(${view.x}px, ${view.y}px) rotate(${view.rot}rad) scale(${view.zoom})` }}>
        <canvas ref={canvasRef} data-testid="drawing-canvas" className="block h-full w-full" style={{ background: PAPER }} />
        {children}
      </div>
      {moved && (
        <button
          type="button"
          className="pill glass absolute bottom-4 left-1/2 z-10 h-11 -translate-x-1/2 px-5 text-[14px]"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setView(IDENTITY)}
        >
          Reset view
        </button>
      )}
    </div>
  );
});
