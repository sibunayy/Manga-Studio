import type { Lesson, Tool, Unit, UnitNumber } from './types';

export type Draft = Omit<Lesson, 'unit' | 'order' | 'id'>;

export function makeUnit(n: UnitNumber, title: string, drafts: Draft[], needs?: Tool[]): Unit {
  return {
    unit: n,
    title,
    ...(needs ? { needs } : {}),
    lessons: drafts.map((d, i) => ({ ...d, unit: n, order: i + 1, id: `u${n}-l${i + 1}` })),
  };
}
