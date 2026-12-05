import type { ReferenceKind } from '../reference/params';
export type { ReferenceKind };

/** A drawing tool or reference a unit needs before it can be switched on. */
export type Tool = 'figure' | 'tone' | 'fill' | 'palette';

export type UnitNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface RubricItem {
  id: string;
  text: string;
}

export interface Lesson {
  id: string;
  unit: UnitNumber;
  order: number;
  title: string;
  skill: string;
  warmup: string;
  steps: [string, string, string, string];
  tip: string;
  payoff: string;
  method: string;
  sourceUrl: string;
  reference: ReferenceKind;
  lightRequired: boolean;
  rubric: RubricItem[];
}

export interface Unit {
  unit: UnitNumber;
  title: string;
  /** Tools this unit needs. The unit stays off until every one is marked ready in availability.ts. */
  needs?: Tool[];
  lessons: Lesson[];
}
