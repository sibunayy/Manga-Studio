import type { Stroke } from './strokes';

/** Screentone densities, light to dark. Real screentone sheets are sold by percentage in much the same steps. */
export const TONE_LEVELS = [0.1, 0.2, 0.3, 0.5, 0.7] as const;
export const DEFAULT_TONE = 0.3;

export interface Swatch {
  name: string;
  color: string;
}

/** A small palette: the ink, a mid grey, skin, and one of each hue. */
export const SWATCHES: readonly Swatch[] = [
  { name: 'Ink black', color: '#000000' },
  { name: 'Slate grey', color: '#5B6573' },
  { name: 'Skin light', color: '#F2C9A8' },
  { name: 'Skin shadow', color: '#D9967A' },
  { name: 'Red', color: '#D6453D' },
  { name: 'Orange', color: '#F0903C' },
  { name: 'Yellow', color: '#F2D13E' },
  { name: 'Green', color: '#4FA36B' },
  { name: 'Blue', color: '#3F7FD8' },
  { name: 'Violet', color: '#7A5BC2' },
  { name: 'White', color: '#FFFFFF' },
];

export const INK_COLOR = SWATCHES[0].color;

const HEX = /^#[0-9a-f]{6}$/i;

export function parseColor(hex: string): [number, number, number] {
  const h = HEX.test(hex) ? hex : INK_COLOR;
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

/** Perceived lightness from 0 (black) to 1 (white), with the weights CSS grayscale() uses. */
export function lightness(hex: string): number {
  const [r, g, b] = parseColor(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** The grey a colour becomes in a greyscale render. */
export function greyOf(hex: string): string {
  const v = Math.round(lightness(hex) * 255).toString(16).padStart(2, '0');
  return `#${v}${v}${v}`;
}

export interface UsedPaint {
  colors: string[];
  tones: number[];
}

/** The distinct flat colours and screentone densities a drawing uses, in the order they first appear. Erased work still counts: it is in the stroke list. */
export function usedPaint(strokes: Stroke[]): UsedPaint {
  const colors: string[] = [];
  const tones: number[] = [];
  for (const s of strokes) {
    if (s.tool !== 'fill' && s.tool !== 'tone') continue;
    if (s.tone === undefined) {
      const c = (s.color ?? INK_COLOR).toLowerCase();
      if (!colors.includes(c)) colors.push(c);
    } else if (!tones.includes(s.tone)) tones.push(s.tone);
  }
  return { colors, tones };
}

/** Tone, fill and the palette belong to the value and colour units (7 and 8). Adding ?tools to the address turns them on for any lesson, so they can be tried early. */
export function toneToolsFor(unit: number, search: string): boolean {
  return unit >= 7 || new URLSearchParams(search).has('tools');
}
