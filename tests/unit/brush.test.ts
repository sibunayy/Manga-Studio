import { describe, expect, it } from 'vitest';
import { DEFAULT_SIZE_SLIDER, opacityFromSlider, sizeFromSlider } from '../../src/canvas/brush';

describe('brush mapping', () => {
  it('maps the size slider ends to 1 px and 24 px', () => {
    expect(sizeFromSlider(0)).toBe(1);
    expect(sizeFromSlider(1)).toBe(24);
  });
  it('clamps out-of-range slider values', () => {
    expect(sizeFromSlider(-3)).toBe(1);
    expect(sizeFromSlider(9)).toBe(24);
    expect(opacityFromSlider(-1)).toBeCloseTo(0.05);
    expect(opacityFromSlider(2)).toBe(1);
  });
  it('default size slider gives the original 2.5 px pencil', () => {
    expect(sizeFromSlider(DEFAULT_SIZE_SLIDER)).toBeCloseTo(2.5);
  });
  it('size grows with the slider', () => {
    expect(sizeFromSlider(0.6)).toBeGreaterThan(sizeFromSlider(0.5));
  });
});
