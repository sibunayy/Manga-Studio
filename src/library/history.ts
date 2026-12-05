import type { AttemptSummary } from '../curriculum/progression';
import type { Attempt } from './db';

export function summaries(attempts: Attempt[]): AttemptSummary[] {
  return attempts
    .filter((a) => a.kind === 'drill' && a.verdict)
    .map((a) => ({ lessonId: a.lessonId, verdict: a.verdict!, finishedAt: a.finishedAt }));
}
