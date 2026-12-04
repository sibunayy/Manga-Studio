const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Slider position (0 to 1) to brush width in px. Squared so the small sizes get most of the travel. */
export function sizeFromSlider(v: number): number {
  const c = clamp01(v);
  return 1 + 23 * c * c;
}

/** Slider position (0 to 1) to ink opacity. Never fully transparent, so a stroke is always visible. */
export function opacityFromSlider(v: number): number {
  return 0.05 + 0.95 * clamp01(v);
}

/** The slider position that gives the app's original 2.5 px pencil. */
export const DEFAULT_SIZE_SLIDER = Math.sqrt((2.5 - 1) / 23);
