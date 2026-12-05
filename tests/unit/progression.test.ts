import { describe, it, expect } from 'vitest';
import { nextLesson, type AttemptSummary } from '../../src/curriculum/progression';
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
