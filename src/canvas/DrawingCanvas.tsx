import { forwardRef, useCallback, useId, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { shouldDraw } from './inputFilter';
import { widthFor, type Point, type Stroke, type Tool } from './strokes';
import { DEFAULT_TONE, INK_COLOR, parseColor } from './palette';
import { floodRegion, grow, maskBounds, nearestFree, seedRadius } from './fill';
import { cellPx, tonePattern } from './tone';
import { PAGE_INSET, gridStep, onPage, pageEdge } from './workspace';

export interface DrawingCanvasHandle {
  /** PNG of the strokes without ghosts. With maxSide, scaled down so the longer side is at most maxSide pixels. */
  toPng(maxSide?: number): Promise<Blob>;
}

interface Props {
  strokes: Stroke[];
  onStrokesChange: (s: Stroke[]) => void;
  tool?: Tool;
  ghostLayers?: Stroke[][];
  baseWidth?: number;
  /** Width in px and opacity stamped onto each new stroke. Without it strokes use baseWidth and full opacity. */
  brush?: { size: number; opacity: number };
  /** Colour, and for a tone or tone fill its density, stamped onto new tone and fill strokes. */
  paint?: { color: string; tone?: number };
  /** Show the page in greyscale, for the value check. Only the view changes; saved images keep their colour. */
  greyscale?: boolean;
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
  if (s.tool === 'fill') return; // a fill is painted from the line art, not stroked
  const a = s.opacity ?? 1;
  const tone = s.tool === 'tone';
  if (a >= 1 && !tone) return paintStroke(ctx, s, scale, base, false);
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
  if (tone) {
    // Keep the screentone dots only where the stroke passed.
    sc.save();
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.globalCompositeOperation = 'source-in';
    sc.fillStyle = tonePattern(sc, s.tone ?? DEFAULT_TONE, cellPx(scale, ctx.getTransform().a || 1), s.color);
    sc.fillRect(0, 0, scratch.width, scratch.height);
    sc.restore();
  }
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
 * Flood-fill the open region under a tap, judged by the line art alone (`ink`), and paint it flat or as
 * screentone into `out`. `out` sits beneath the line art, so the fill runs under the soft edge of its outline
 * and filling again replaces the old fill. Returns false when the tap found no open paper.
 */
function applyFill(ink: HTMLCanvasElement, out: HTMLCanvasElement, s: Stroke, scale: number, dpr: number): boolean {
  const pt = s.points[0];
  if (!pt) return false;
  const w = ink.width, h = ink.height;
  const data = ink.getContext('2d')!.getImageData(0, 0, w, h).data;
  const seed = nearestFree(data, w, h, Math.round(pt.x * scale * dpr), Math.round(pt.y * scale * dpr), seedRadius(dpr));
  if (!seed) return false;
  const mask = grow(floodRegion(data, w, h, seed.x, seed.y), w, h, Math.max(1, Math.round(dpr)));
  const box = maskBounds(mask, w, h);
  if (!box) return false;
  const tmp = document.createElement('canvas');
  tmp.width = box.w;
  tmp.height = box.h;
  const t = tmp.getContext('2d')!;
  const img = t.createImageData(box.w, box.h);
  const [r, g, b] = parseColor(s.color ?? INK_COLOR);
  for (let y = 0; y < box.h; y++) {
    for (let x = 0; x < box.w; x++) {
      if (!mask[(box.y + y) * w + box.x + x]) continue;
      const i = (y * box.w + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  t.putImageData(img, 0, 0);
  const o = out.getContext('2d')!;
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.globalCompositeOperation = 'destination-out';
  o.drawImage(tmp, box.x, box.y);
  if (s.tone !== undefined) {
    t.globalCompositeOperation = 'source-in';
    t.translate(-box.x, -box.y);
    t.fillStyle = tonePattern(t, s.tone, cellPx(scale, dpr), s.color);
    t.fillRect(box.x, box.y, box.w, box.h);
  }
  o.globalCompositeOperation = 'source-over';
  o.drawImage(tmp, box.x, box.y);
  tmp.width = tmp.height = 0;
  return true;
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
  { strokes, onStrokesChange, tool = 'pencil', ghostLayers = NO_GHOSTS, baseWidth = 2.5, brush, paint, greyscale, className, onUndo, onRedo, children },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useRef<{ id: number; stroke: Stroke } | null>(null);
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;
  const scaleRef = useRef(1);
  const strokeLayer = useRef<HTMLCanvasElement | null>(null);
  const ghostLayer = useRef<HTMLCanvasElement | null>(null);
  /** Fills, painted beneath the line art. Only exists while the drawing has a fill. */
  const fillLayer = useRef<HTMLCanvasElement | null>(null);
  /** What the cached layers currently show, so a new stroke is painted on top instead of replaying the page. */
  const painted = useRef<{ key: string; list: Stroke[]; ghosts: Stroke[][] } | null>(null);
  const frame = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  /** Where the page sits when the view is at rest. Every screen point is measured from here, so pointers and the view share one origin. */
  const gridId = useId().replace(/:/g, '');
  const stageRef = useRef<HTMLDivElement>(null);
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
    if (fillLayer.current) ctx.drawImage(fillLayer.current, 0, 0);
    if (strokeLayer.current) ctx.drawImage(strokeLayer.current, 0, 0);
    if (active.current) {
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStroke(ctx, active.current.stroke, scaleRef.current, baseWidth);
    }
  }, [baseWidth]);

  /** Bring the cached layers up to date: after a stroke is committed, ghosts change, or the canvas resizes. */
  const rebuild = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const r = { width: c.offsetWidth, height: c.offsetHeight };
    const dpr = window.devicePixelRatio || 1;
    const list = strokesRef.current;
    scaleRef.current = fitScale(r.width, r.height, [list, ...ghostLayers]);
    c.dataset.scale = String(scaleRef.current);
    // Reuse the layers: allocating two full-size canvases per stroke exhausted iPad Safari's canvas memory.
    strokeLayer.current = layerCanvas(c.width, c.height, strokeLayer.current);
    ghostLayer.current = layerCanvas(c.width, c.height, ghostLayer.current);
    const key = `${c.width}x${c.height}|${dpr}|${scaleRef.current}|${baseWidth}`;
    const prev = painted.current?.key === key ? painted.current : null;
    const ink = strokeLayer.current;
    const ictx = ink.getContext('2d')!;
    if (!prev || prev.ghosts !== ghostLayers) {
      const g = ghostLayer.current.getContext('2d')!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.globalAlpha = 0.2;
      for (const l of ghostLayers) for (const s of l) drawStroke(g, s, scaleRef.current, baseWidth);
      g.globalAlpha = 1;
    }
    // A new stroke at the end of the list paints on top of what is cached; anything else replays the page.
    const grew = prev !== null && prev.list.length <= list.length && prev.list.every((s, i) => s === list[i]);
    const from = grew ? prev.list.length : 0;
    if (list.some((s) => s.tool === 'fill')) fillLayer.current = layerCanvas(c.width, c.height, fillLayer.current);
    else if (fillLayer.current) {
      release(fillLayer.current);
      fillLayer.current = null;
    }
    const fill = fillLayer.current;
    if (from === 0) {
      for (const l of [ink, fill]) l?.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    }
    ictx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const s of list.slice(from)) {
      if (s.tool === 'fill') {
        if (fill) applyFill(ink, fill, s, scaleRef.current, dpr);
        continue;
      }
      drawStroke(ictx, s, scaleRef.current, baseWidth);
      if (s.tool === 'eraser' && fill) {
        const f = fill.getContext('2d')!;
        f.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawStroke(f, s, scaleRef.current, baseWidth);
      }
    }
    painted.current = { key, list, ghosts: ghostLayers };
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
      for (const l of [strokeLayer.current, ghostLayer.current, fillLayer.current]) if (l) release(l);
      strokeLayer.current = ghostLayer.current = fillLayer.current = null;
      painted.current = null;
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
    const r = stageRef.current!.getBoundingClientRect();
    const v = viewRef.current;
    const dx = e.clientX - r.left - v.x;
    const dy = e.clientY - r.top - v.y;
    const c = Math.cos(-v.rot), sn = Math.sin(-v.rot);
    const lx = (dx * c - dy * sn) / v.zoom;
    const ly = (dx * sn + dy * c) / v.zoom;
    const s = scaleRef.current;
    return { x: lx / s, y: ly / s, p: e.pressure || 0.5, t: e.timeStamp };
  };

  /** Whether a fill tapped here would find open paper, so a tap on a line leaves no empty undo step. */
  const canFillAt = (p: Point) => {
    const ink = strokeLayer.current;
    if (!ink) return false;
    const dpr = window.devicePixelRatio || 1;
    const rad = seedRadius(dpr);
    const x = Math.round(p.x * scaleRef.current * dpr), y = Math.round(p.y * scaleRef.current * dpr);
    const x0 = Math.max(0, x - rad), y0 = Math.max(0, y - rad);
    const w = Math.min(ink.width, x + rad + 1) - x0, h = Math.min(ink.height, y + rad + 1) - y0;
    if (w <= 0 || h <= 0) return false;
    const d = ink.getContext('2d')!.getImageData(x0, y0, w, h).data;
    return !!nearestFree(d, w, h, x - x0, y - y0, rad);
  };

  const pair = () => {
    const [a, b] = [...touches.current.values()];
    return { c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d: Math.hypot(b.x - a.x, b.y - a.y) || 1, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  };

  const touchDown = (e: React.PointerEvent) => {
    const r = stageRef.current!.getBoundingClientRect();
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
    const r = stageRef.current!.getBoundingClientRect();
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
    const first = toPoint(e.nativeEvent);
    // The workspace around the page is not drawable: a stroke has to start on the page.
    const cv = canvasRef.current!;
    if (!onPage(first.x * scaleRef.current, first.y * scaleRef.current, cv.offsetWidth, cv.offsetHeight)) return;
    if (tool === 'fill' && !canFillAt(first)) return;
    const stroke: Stroke = { tool, points: [first] };
    if (brush && tool !== 'fill') {
      stroke.width = brush.size;
      stroke.opacity = brush.opacity;
    }
    if (tool === 'tone' || tool === 'fill') {
      if (paint?.color && paint.color !== INK_COLOR) stroke.color = paint.color;
      if (tool === 'tone') stroke.tone = paint?.tone ?? DEFAULT_TONE;
      else if (paint?.tone !== undefined) stroke.tone = paint.tone;
    }
    active.current = { id: e.pointerId, stroke };
    schedule();
  };

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return touchMove(e);
    const a = active.current;
    if (!a || e.pointerId !== a.id || a.stroke.tool === 'fill') return;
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
  const step = gridStep(view.zoom);
  return (
    <div
      ref={wrapRef}
      data-testid="canvas-viewport"
      data-view={`${view.x.toFixed(1)},${view.y.toFixed(1)},${view.rot.toFixed(3)},${view.zoom.toFixed(3)}`}
      className={`relative overflow-hidden bg-desk ${className ?? 'h-full w-full'}`}
      style={{ touchAction: 'none' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onLostPointerCapture={onUp}
    >
      {/* The dot grid is the workspace's own layer: it pans, twists and zooms with the view but sits under the page and is never saved. */}
      <svg aria-hidden="true" data-testid="workspace-grid" className="pointer-events-none absolute inset-0 h-full w-full">
        <defs>
          <pattern
            id={gridId}
            width={step}
            height={step}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${PAGE_INSET + view.x} ${PAGE_INSET + view.y}) rotate(${(view.rot * 180) / Math.PI})`}
          >
            <circle cx={step / 2} cy={step / 2} r="1.4" style={{ fill: 'var(--color-dots)' }} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${gridId})`} />
      </svg>
      <div ref={stageRef} className="absolute" style={{ inset: PAGE_INSET }}>
        <div
          data-testid="page-bounds"
          className="relative h-full w-full overflow-hidden"
          style={{ transformOrigin: '0 0', transform: `translate(${view.x}px, ${view.y}px) rotate(${view.rot}rad) scale(${view.zoom})`, ...pageEdge(view.zoom) }}
        >
          <canvas ref={canvasRef} data-testid="drawing-canvas" className="block h-full w-full" style={{ background: PAPER, filter: greyscale ? 'grayscale(1)' : undefined }} />
          {children}
        </div>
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
