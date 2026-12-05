/**
 * Manga-style body proportions. One value per quantity, applied to both sides of the body, so
 * left and right limbs always have the same length. Sliders in the reference window edit these.
 */
export interface Proportions {
  /** Total height measured in head heights. Manga runs tall, roughly 7 to 9. */
  heads: number;
  /** Floor to hip joint, as a share of total height. */
  legs: number;
  /** Shoulder joint to shoulder joint, in head heights. */
  shoulders: number;
  /** Thickness of limbs and torso, 1 is average. */
  build: number;
}

export type ProportionKey = keyof Proportions;

export const PROPORTION_RANGES: Record<ProportionKey, { min: number; max: number; step: number; label: string }> = {
  heads: { min: 6, max: 9, step: 0.1, label: 'Height' },
  legs: { min: 0.42, max: 0.54, step: 0.01, label: 'Legs' },
  shoulders: { min: 1.2, max: 2.4, step: 0.05, label: 'Shoulders' },
  build: { min: 0.7, max: 1.4, step: 0.05, label: 'Build' },
};

export const PROPORTION_KEYS = Object.keys(PROPORTION_RANGES) as ProportionKey[];

export const DEFAULT_PROPORTIONS: Proportions = { heads: 7.5, legs: 0.47, shoulders: 1.7, build: 1 };

export function clampProportions(p: Partial<Proportions>): Proportions {
  const out = { ...DEFAULT_PROPORTIONS };
  for (const k of PROPORTION_KEYS) {
    const v = p[k];
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(PROPORTION_RANGES[k].max, Math.max(PROPORTION_RANGES[k].min, v));
  }
  return out;
}

const round = (v: number, places = 1000) => Math.round(v * places) / places;

/** A random but believable body: a narrower band than the sliders allow. */
export function rollProportions(r: () => number): Proportions {
  const between = (a: number, b: number) => round(a + r() * (b - a));
  return {
    heads: between(6.8, 8.6),
    legs: between(0.45, 0.51),
    shoulders: between(1.4, 2.1),
    build: between(0.8, 1.2),
  };
}
