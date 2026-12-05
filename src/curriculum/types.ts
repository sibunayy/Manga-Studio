import type { ReferenceKind } from '../reference/params';
export type { ReferenceKind };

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
  lessons: Lesson[];
}
