import { describe, it, expect } from 'vitest';
import { widthFor, serialise, deserialise, type Stroke } from '../../src/canvas/strokes';

describe('widthFor', () => {
  it('maps pressure 0 to 0.35 × base', () => expect(widthFor(0, 10)).toBeCloseTo(3.5));
  it('maps pressure 1 to 1.6 × base', () => expect(widthFor(1, 10)).toBeCloseTo(16));
  it('is linear at the midpoint', () => expect(widthFor(0.5, 10)).toBeCloseTo(9.75));
  it('clamps pressure outside 0..1', () => {
    expect(widthFor(-1, 10)).toBeCloseTo(3.5);
    expect(widthFor(2, 10)).toBeCloseTo(16);
  });
});

describe('serialise', () => {
  it('round-trips strokes', () => {
    const s: Stroke[] = [{ tool: 'pencil', points: [{ x: 0.1, y: 0.2, p: 0.5, t: 1 }] }, { tool: 'eraser', points: [] }];
    expect(deserialise(serialise(s))).toEqual(s);
  });
  it('deserialise of bad input gives an empty list', () => expect(deserialise('nope')).toEqual([]));
});

describe('tone and fill strokes', () => {
  it('round-trip their colour and tone, and old saves without them still load', () => {
    const s: Stroke[] = [
      { tool: 'tone', points: [{ x: 0.1, y: 0.2, p: 0.5, t: 1 }], width: 9, opacity: 1, tone: 0.3, color: '#D6453D' },
      { tool: 'fill', points: [{ x: 0.3, y: 0.4, p: 0.5, t: 2 }], color: '#3F7FD8' },
    ];
    expect(deserialise(serialise(s))).toEqual(s);
    expect(deserialise('[{"tool":"pencil","points":[]}]')).toEqual([{ tool: 'pencil', points: [] }]);
  });
});
