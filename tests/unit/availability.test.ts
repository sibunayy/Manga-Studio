import { describe, expect, it } from 'vitest';
import { TOOLS_READY, unitReady } from '../../src/curriculum/availability';
import { ALL_UNITS, LOCKED_UNITS, UNITS, allLessons, definedLessons, lessonById } from '../../src/curriculum/units';

describe('units 6 to 8 switch', () => {
  it('all eight units are written, in order', () => {
    expect(ALL_UNITS.map((u) => u.unit)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(ALL_UNITS.map((u) => u.title)).toEqual(['Lines', '3D forms', 'Light and shading', 'Manga construction', 'Proportion', 'Gesture and pose', 'Value', 'Colour']);
  });

  it('every unit has four lessons with unique ids', () => {
    for (const u of ALL_UNITS) expect(u.lessons.length).toBeGreaterThanOrEqual(4);
    const ids = definedLessons().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('a unit is switched on only when every tool it needs is ready', () => {
    expect(unitReady(undefined)).toBe(true);
    expect(unitReady(['figure'])).toBe(TOOLS_READY.figure);
    expect(unitReady(['fill', 'palette'])).toBe(TOOLS_READY.fill && TOOLS_READY.palette);
  });

  it('a unit is either live or locked, and locked lessons stay out of the lesson order', () => {
    expect([...UNITS, ...LOCKED_UNITS].map((u) => u.unit).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    const live = new Set(allLessons().map((l) => l.id));
    for (const u of UNITS) for (const l of u.lessons) expect(live.has(l.id)).toBe(true);
    for (const u of LOCKED_UNITS) for (const l of u.lessons) {
      expect(live.has(l.id)).toBe(false);
      expect(lessonById(l.id)).toBeUndefined();
    }
  });

  it('units 1 to 5 never wait on a tool', () => {
    for (const u of ALL_UNITS.filter((x) => x.unit <= 5)) expect(u.needs).toBeUndefined();
  });

  it('unit 6 needs the figure, unit 7 the tone brush, unit 8 fill and palette', () => {
    const needs = (n: number) => ALL_UNITS.find((u) => u.unit === n)?.needs;
    expect(needs(6)).toEqual(['figure']);
    expect(needs(7)).toEqual(['tone']);
    expect(needs(8)).toEqual(['fill', 'palette']);
  });

  it('unit 6 lessons use the figure reference and units 7 and 8 never do', () => {
    for (const l of definedLessons()) {
      if (l.unit === 6) expect(l.reference).toBe('figure');
      if (l.unit >= 7) expect(l.reference).not.toBe('figure');
    }
  });
});
