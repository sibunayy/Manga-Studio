import type { ReferenceKind } from '../reference/params';
export type { ReferenceKind };

export interface RubricItem {
  id: string;
  text: string;
}

export interface Lesson {
  id: string;
  unit: 1 | 2 | 3;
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
  unit: 1 | 2 | 3;
  title: string;
  lessons: Lesson[];
}
