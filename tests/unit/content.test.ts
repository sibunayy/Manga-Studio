import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { definedLessons } from '../../src/curriculum/units';
import { CONTENT } from '../../src/lesson/content';
import { FigureSvg, hasFigure } from '../../src/figures/lessons';

describe('lesson content', () => {
  for (const l of definedLessons()) {
    it(`${l.id} has figure, notes and in-app references without links`, () => {
      expect(hasFigure(l.id)).toBe(true);
      const c = CONTENT[l.id];
      expect(c.notes.length).toBeGreaterThanOrEqual(3);
      expect(c.refs.length).toBeGreaterThanOrEqual(1);
      for (const r of c.refs) expect(`${r.source}${r.author}${r.takeaway}`).not.toMatch(/https?:|www\./);
    });
  }
});

describe('annotated examples', () => {
  for (const l of definedLessons()) {
    it(`${l.id} has one numbered marker per note`, () => {
      const svg = renderToStaticMarkup(createElement(FigureSvg, { lessonId: l.id, stage: 'example', title: l.title }));
      const markers = svg.match(/<circle[^>]*r="10"[^>]*fill="#E5483F"/g) ?? [];
      expect(markers.length).toBe(CONTENT[l.id].notes.length);
    });
  }
});
