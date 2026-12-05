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

describe('real-world photos', () => {
  it('every photo a lesson uses exists with credit and an open licence', async () => {
    const { PHOTO_USE, photosFor } = await import('../../src/lesson/photos');
    const { existsSync } = await import('node:fs');
    for (const id of Object.keys(PHOTO_USE)) {
      const got = photosFor(id);
      expect(got.length, id).toBe(PHOTO_USE[id].length);
      for (const p of got) {
        expect(existsSync(`public/${p.src}`), p.src).toBe(true);
        expect(p.author.length).toBeGreaterThan(2);
        expect(p.licence).toMatch(/public domain|no restrictions|cc0|cc by/i);
        expect(p.page).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      }
    }
  });
});
