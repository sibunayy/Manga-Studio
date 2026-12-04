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
const REVIEW_AGE = 3 * DAY;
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
  let lastReviewIndex = -1;
  sorted.forEach((s, i) => {
    if (passedAt.has(s.lessonId)) lastReviewIndex = i;
    if (s.verdict === 'got-it' && !passedAt.has(s.lessonId)) passedAt.set(s.lessonId, s.finishedAt);
    lastPractised.set(s.lessonId, s.finishedAt);
  });

  const sessionsSinceReview = sorted.length - 1 - lastReviewIndex;
  if (sessionsSinceReview >= SESSIONS_BETWEEN_REVIEWS) {
    const candidates = [...passedAt.keys()]
      .filter((id) => id !== last.lessonId)
      .filter((id) => {
        const practised = lastPractised.get(id)!;
        const reviewedSince = practised > passedAt.get(id)!;
        return !reviewedSince && now - practised >= REVIEW_AGE;
      })
      .sort((a, b) => lastPractised.get(a)! - lastPractised.get(b)!);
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
