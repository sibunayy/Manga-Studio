import { describe, expect, it } from 'vitest';
import { allLessons } from '../../src/curriculum/units';
import { CONTENT } from '../../src/lesson/content';
import { hasFigure } from '../../src/figures/lessons';

describe('lesson content', () => {
  for (const l of allLessons()) {
    it(`${l.id} has figure, notes and in-app references without links`, () => {
      expect(hasFigure(l.id)).toBe(true);
      const c = CONTENT[l.id];
      expect(c.notes.length).toBeGreaterThanOrEqual(3);
      expect(c.refs.length).toBeGreaterThanOrEqual(1);
      for (const r of c.refs) expect(`${r.source}${r.author}${r.takeaway}`).not.toMatch(/https?:|www\./);
    });
  }
});
