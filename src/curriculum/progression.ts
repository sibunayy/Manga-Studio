import type { Lesson } from './types';
import { allLessons, lessonById } from './units';

export type Verdict = 'got-it' | 'again';

export interface AttemptSummary {
  lessonId: string;
  verdict: Verdict;
  finishedAt: number;
}

export interface NextUp {
  lesson: Lesson;
  reason: 'new' | 'again' | 'review';
}

const DAY = 86_400_000;
/** How long a passed lesson rests before it is due for review, by how many times it has been successfully reviewed. Later reviews are spaced further apart. */
const REVIEW_INTERVALS = [3 * DAY, 7 * DAY, 14 * DAY, 30 * DAY];
const SESSIONS_BETWEEN_REVIEWS = 3;

export function nextLesson(history: AttemptSummary[], now: number): NextUp {
  const lessons = allLessons();
  const sorted = [...history].sort((a, b) => a.finishedAt - b.finishedAt);
  const last = sorted[sorted.length - 1];

  if (!last) return { lesson: lessons[0], reason: 'new' };

  if (last.verdict === 'again') {
    const lesson = lessonById(last.lessonId);
    if (lesson) return { lesson, reason: 'again' };
  }

  // Mark which sessions were reviews: practice of a lesson already passed earlier.
  const passedAt = new Map<string, number>();
  const lastPractised = new Map<string, number>();
  const reviewsPassed = new Map<string, number>();
  let lastReviewIndex = -1;
  sorted.forEach((s, i) => {
    if (passedAt.has(s.lessonId)) {
      lastReviewIndex = i;
      if (s.verdict === 'got-it') reviewsPassed.set(s.lessonId, (reviewsPassed.get(s.lessonId) ?? 0) + 1);
    } else if (s.verdict === 'got-it') {
      passedAt.set(s.lessonId, s.finishedAt);
    }
    lastPractised.set(s.lessonId, s.finishedAt);
  });

  const sessionsSinceReview = sorted.length - 1 - lastReviewIndex;
  if (sessionsSinceReview >= SESSIONS_BETWEEN_REVIEWS) {
    // Due once its rest has passed. The most overdue lesson goes first.
    const overdue = (id: string) =>
      now - lastPractised.get(id)! - REVIEW_INTERVALS[Math.min(reviewsPassed.get(id) ?? 0, REVIEW_INTERVALS.length - 1)];
    const candidates = [...passedAt.keys()]
      .filter((id) => id !== last.lessonId && overdue(id) >= 0)
      .sort((a, b) => overdue(b) - overdue(a));
    const lesson = candidates.length ? lessonById(candidates[0]) : undefined;
    if (lesson) return { lesson, reason: 'review' };
  }

  const fresh = lessons.find((l) => !passedAt.has(l.id));
  if (fresh) return { lesson: fresh, reason: 'new' };

  const stalest = [...lessons].sort(
    (a, b) => (lastPractised.get(a.id) ?? 0) - (lastPractised.get(b.id) ?? 0),
  )[0];
  return { lesson: stalest, reason: 'review' };
}

/** How strongly the dashed guide lines show. A lesson you keep passing needs them less. */
const SCAFFOLD_STRENGTHS = [1, 0.65, 0.4];

/**
 * Passing a lesson fades its guides one step, and an "again" brings one back, so they return when you struggle.
 * A first try always gets the full guide, and the guides never fade below a visible floor.
 */
export function scaffoldStrength(history: AttemptSummary[], lessonId: string): number {
  let passes = 0;
  for (const h of [...history].sort((a, b) => a.finishedAt - b.finishedAt)) {
    if (h.lessonId !== lessonId) continue;
    passes = h.verdict === 'got-it' ? passes + 1 : Math.max(0, passes - 1);
  }
  return SCAFFOLD_STRENGTHS[Math.min(passes, SCAFFOLD_STRENGTHS.length - 1)];
}
