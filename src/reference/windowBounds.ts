export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Size {
  width: number;
  height: number;
}

export function clampRect(r: Rect, viewport: Size, min = 160): Rect {
  const max = Math.max(min, Math.min(viewport.width, viewport.height) * 0.7);
  const w = Math.min(max, Math.max(min, r.w));
  const h = Math.min(max, Math.max(min, r.h));
  const x = Math.min(Math.max(0, r.x), Math.max(0, viewport.width - w));
  const y = Math.min(Math.max(0, r.y), Math.max(0, viewport.height - h));
  return { x, y, w, h };
}
