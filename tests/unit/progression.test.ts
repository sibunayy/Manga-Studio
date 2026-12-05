import { describe, it, expect } from 'vitest';
import { nextLesson, scaffoldStrength, type AttemptSummary } from '../../src/curriculum/progression';
import { allLessons } from '../../src/curriculum/units';

const DAY = 86_400_000;
const NOW = 100 * DAY;
const L = allLessons();
const got = (id: string, t: number): AttemptSummary => ({ lessonId: id, verdict: 'got-it', finishedAt: t });
const again = (id: string, t: number): AttemptSummary => ({ lessonId: id, verdict: 'again', finishedAt: t });

describe('nextLesson', () => {
  it('no history gives the first lesson as new', () => {
    const n = nextLesson([], NOW);
    expect(n.lesson.id).toBe(L[0].id);
    expect(n.reason).toBe('new');
  });

  it("last verdict 'again' repeats the same lesson", () => {
    const n = nextLesson([got('u1-l1', NOW - 2 * DAY), again('u1-l2', NOW - DAY)], NOW);
    expect(n.lesson.id).toBe('u1-l2');
    expect(n.reason).toBe('again');
  });

  it('otherwise gives the first lesson without got-it', () => {
    const n = nextLesson([got('u1-l1', NOW - DAY)], NOW);
    expect(n.lesson.id).toBe('u1-l2');
    expect(n.reason).toBe('new');
  });

  it('review is due after 3 sessions when a lesson passed 3+ days ago is unreviewed', () => {
    const h = [
      got('u1-l1', NOW - 10 * DAY),
      got('u1-l2', NOW - 3 * DAY),
      got('u1-l3', NOW - 2 * DAY),
      got('u1-l4', NOW - DAY),
    ];
    const n = nextLesson(h, NOW);
    expect(n.reason).toBe('review');
    expect(n.lesson.id).toBe('u1-l1');
  });

  it('no review when fewer than 3 sessions since the last review', () => {
    const h = [
      got('u1-l1', NOW - 10 * DAY),
      got('u1-l2', NOW - 9 * DAY),
      got('u1-l1', NOW - 5 * DAY), // review of l1
      got('u1-l3', NOW - DAY),
    ];
    const n = nextLesson(h, NOW);
    expect(n.reason).toBe('new');
    expect(n.lesson.id).toBe('u1-l4');
  });

  it('review never picks the lesson just finished', () => {
    const h = [
      got('u1-l2', NOW - 20 * DAY),
      got('u1-l3', NOW - 19 * DAY),
      got('u1-l4', NOW - 18 * DAY),
      got('u1-l1', NOW - 4 * DAY),
    ];
    const n = nextLesson(h, NOW);
    expect(n.reason).toBe('review');
    expect(n.lesson.id).not.toBe('u1-l1');
  });

  it('completed curriculum returns the least recently practised lesson', () => {
    const h = L.map((l, i) => got(l.id, NOW - DAY + i)); // all within the last day, so no review is due by age
    const n = nextLesson(h, NOW);
    expect(n.reason).toBe('review');
    expect(n.lesson.id).toBe(L[0].id);
  });
});

describe('review cadence spreads out', () => {
  // Three filler sessions of other lessons so the "every 4th session" gate is open.
  const filler = [got('u1-l3', NOW - 2 * DAY), got('u1-l4', NOW - 1.5 * DAY), got('u1-l5', NOW - DAY)];

  it('a lesson reviewed once is not due again after 3 days', () => {
    const h = [got('u1-l1', NOW - 40 * DAY), got('u1-l1', NOW - 5 * DAY), ...filler];
    // l1's second rest is 7 days and only 5 have passed, so nothing is due
    expect(nextLesson(h, NOW).reason).toBe('new');
  });

  it('a reviewed lesson comes back once its longer rest is over', () => {
    const h = [got('u1-l1', NOW - 40 * DAY), got('u1-l1', NOW - 8 * DAY), ...filler];
    expect(nextLesson(h, NOW)).toMatchObject({ reason: 'review', lesson: { id: 'u1-l1' } });
  });

  it('the most overdue lesson goes first', () => {
    const h = [got('u1-l1', NOW - 20 * DAY), got('u1-l2', NOW - 30 * DAY), ...filler];
    expect(nextLesson(h, NOW).lesson.id).toBe('u1-l2');
  });

  it('a failed review does not count as a pass, so the rest stays short', () => {
    const h = [got('u1-l1', NOW - 40 * DAY), again('u1-l1', NOW - 20 * DAY), got('u1-l1', NOW - 19.5 * DAY), ...filler];
    // one successful review so far: rest is 7 days, and 19.5 have passed
    expect(nextLesson(h, NOW)).toMatchObject({ reason: 'review', lesson: { id: 'u1-l1' } });
  });
});

describe('scaffoldStrength', () => {
  it('a first try gets the full guide', () => {
    expect(scaffoldStrength([], 'u1-l1')).toBe(1);
    expect(scaffoldStrength([got('u1-l2', 1)], 'u1-l1')).toBe(1);
  });

  it('fades with each pass and stops at a visible floor', () => {
    const passes = (n: number) => Array.from({ length: n }, (_, i) => got('u1-l1', i + 1));
    expect(scaffoldStrength(passes(1), 'u1-l1')).toBe(0.65);
    expect(scaffoldStrength(passes(2), 'u1-l1')).toBe(0.4);
    expect(scaffoldStrength(passes(9), 'u1-l1')).toBe(0.4);
  });

  it('an again brings a step of guide back', () => {
    expect(scaffoldStrength([got('u1-l1', 1), got('u1-l1', 2), again('u1-l1', 3)], 'u1-l1')).toBe(0.65);
    expect(scaffoldStrength([again('u1-l1', 1), again('u1-l1', 2)], 'u1-l1')).toBe(1);
  });

  it('does not depend on the order history arrives in', () => {
    expect(scaffoldStrength([again('u1-l1', 3), got('u1-l1', 1), got('u1-l1', 2)], 'u1-l1')).toBe(0.65);
  });
});
