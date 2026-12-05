import { describe, it, expect } from 'vitest';
import { greyOf, INK_COLOR, lightness, SWATCHES, toneToolsFor, usedPaint } from '../../src/canvas/palette';
import { cellPx, dotRadius, MAX_DENSITY } from '../../src/canvas/tone';
import type { Stroke } from '../../src/canvas/strokes';

const pt = { x: 0.1, y: 0.1, p: 1, t: 0 };

describe('palette', () => {
  it('starts with the ink black and has only #rrggbb colours', () => {
    expect(INK_COLOR).toBe('#000000');
    for (const s of SWATCHES) expect(s.color).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it('maps black to 0, white to 1, and green lighter than blue like CSS grayscale', () => {
    expect(lightness('#000000')).toBe(0);
    expect(lightness('#FFFFFF')).toBeCloseTo(1);
    expect(greyOf('#FFFFFF')).toBe('#ffffff');
    expect(lightness('#00FF00')).toBeGreaterThan(lightness('#0000FF'));
  });
  it('gives equal-looking colours different greys only when their lightness differs', () => {
    expect(greyOf('#808080')).toBe('#808080');
  });
});

describe('usedPaint', () => {
  it('lists distinct flat colours and tones from fills and tone strokes only, in order', () => {
    const strokes: Stroke[] = [
      { tool: 'pencil', points: [pt] },
      { tool: 'fill', points: [pt], color: '#D6453D' },
      { tool: 'fill', points: [pt], color: '#d6453d' },
      { tool: 'tone', points: [pt], tone: 0.3 },
      { tool: 'fill', points: [pt], color: '#3F7FD8', tone: 0.5 },
      { tool: 'tone', points: [pt], tone: 0.3, color: '#3F7FD8' },
      { tool: 'fill', points: [pt] },
    ];
    expect(usedPaint(strokes)).toEqual({ colors: ['#d6453d', '#000000'], tones: [0.3, 0.5] });
  });
  it('is empty for line work', () => expect(usedPaint([{ tool: 'pencil', points: [pt] }])).toEqual({ colors: [], tones: [] }));
});

describe('toneToolsFor', () => {
  it('is on for units 7 and 8, off before them, and on anywhere with ?tools', () => {
    expect(toneToolsFor(7, '')).toBe(true);
    expect(toneToolsFor(8, '')).toBe(true);
    expect(toneToolsFor(3, '')).toBe(false);
    expect(toneToolsFor(3, '?tools')).toBe(true);
    expect(toneToolsFor(3, '?harness=x')).toBe(false);
  });
});

describe('screentone geometry', () => {
  it('grows the dot with density and caps before the dots touch', () => {
    expect(dotRadius(12, 0.5)).toBeGreaterThan(dotRadius(12, 0.1));
    expect(dotRadius(12, 5)).toBeCloseTo(dotRadius(12, MAX_DENSITY));
    expect(dotRadius(12, 0)).toBe(0);
  });
  it('covers the asked share of a cell', () => {
    const r = dotRadius(20, 0.3);
    expect((2 * Math.PI * r * r) / (20 * 20)).toBeCloseTo(0.3);
  });
  it('sizes the cell with the page and never below a few pixels', () => {
    expect(cellPx(800, 2)).toBeGreaterThan(cellPx(400, 2));
    expect(cellPx(10, 1)).toBeGreaterThanOrEqual(6);
  });
});
