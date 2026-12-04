export interface Point {
  x: number;
  y: number;
  p: number;
  t: number;
}

export interface Stroke {
  tool: 'pencil' | 'eraser';
  points: Point[];
  /** Brush width in px at full pressure scale; absent in older saves, which use the canvas default. */
  width?: number;
  /** 0 to 1; absent means fully opaque. */
  opacity?: number;
}

export function widthFor(p: number, base: number): number {
  const c = Math.min(1, Math.max(0, p));
  return base * (0.35 + 1.25 * c);
}

export function serialise(strokes: Stroke[]): string {
  return JSON.stringify(strokes);
}

export function deserialise(s: string): Stroke[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
