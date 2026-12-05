import { describe, it, expect } from 'vitest';
import { ALL_UNITS, UNITS, allLessons, definedLessons, lessonById } from '../../src/curriculum/units';

describe('curriculum units', () => {
  const lessons = definedLessons();

  it('ids are unique', () => {
    const ids = lessons.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every lesson has an https sourceUrl and a non-empty method', () => {
    for (const l of lessons) {
      expect(l.sourceUrl.startsWith('https://')).toBe(true);
      expect(l.method.trim().length).toBeGreaterThan(0);
    }
  });

  it('every lesson has 2–3 rubric items', () => {
    for (const l of lessons) {
      expect(l.rubric.length).toBeGreaterThanOrEqual(2);
      expect(l.rubric.length).toBeLessThanOrEqual(3);
    }
  });

  it('allLessons is ordered by unit then order', () => {
    const keys = lessons.map((l) => l.unit * 100 + l.order);
    expect([...keys].sort((a, b) => a - b)).toEqual(keys);
  });

  it("unit 1 lessons use reference 'none' or 'sphere'", () => {
    for (const l of lessons.filter((x) => x.unit === 1)) {
      expect(['none', 'sphere']).toContain(l.reference);
    }
  });

  it('every unit 3 lesson has lightRequired true', () => {
    const u3 = lessons.filter((x) => x.unit === 3);
    expect(u3.length).toBeGreaterThan(0);
    for (const l of u3) expect(l.lightRequired).toBe(true);
  });

  it("no lesson text contains '!'", () => {
    expect(JSON.stringify(ALL_UNITS)).not.toContain('!');
  });

  it("switched-on unit titles are in curriculum order", () => {
    expect(UNITS.map((u) => u.title)).toEqual(['Lines', '3D forms', 'Light and shading', 'Manga construction', 'Proportion', 'Gesture and pose', 'Value', 'Colour']);
  });

  it('all eight units are switched on now that every tool has shipped', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(allLessons().length).toBe(lessons.length);
  });

  it('lessonById finds lessons and returns undefined for unknown ids', () => {
    expect(lessonById('u1-l1')?.unit).toBe(1);
    expect(lessonById('nope')).toBeUndefined();
  });
});
