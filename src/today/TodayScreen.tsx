import { useEffect, useState } from 'react';
import { nextLesson, type NextUp } from '../curriculum/progression';
import { listAttempts } from '../library/db';
import { summaries } from '../library/history';
import type { Lesson } from '../curriculum/types';
import type { Route } from '../App';

const LABEL: Record<NextUp['reason'], string> = { new: 'Continue', again: 'Try again', review: 'Review' };

export function TodayScreen({ onStart, go }: { onStart: (l: Lesson) => void; go: (r: Route) => void }) {
  const [next, setNext] = useState<NextUp | null>(null);
  useEffect(() => {
    listAttempts()
      .catch(() => [])
      .then((all) => setNext(nextLesson(summaries(all), Date.now())));
  }, []);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-8">
      <p className="text-base text-chrome-2">Today</p>
      {next && (
        <>
          <button
            className="min-h-24 max-w-xl rounded-2xl bg-ink px-10 py-6 text-2xl text-paper"
            onClick={() => onStart(next.lesson)}
          >
            {LABEL[next.reason]}: {next.lesson.title}
          </button>
          <p className="text-base text-chrome-3">Unit {next.lesson.unit} · {next.lesson.skill} · about 20 minutes</p>
        </>
      )}
      <div className="flex gap-3">
        <button className="h-12 rounded-xl border border-chrome-1 bg-white px-5 text-base" onClick={() => go('map')}>Lesson map</button>
        <button className="h-12 rounded-xl border border-chrome-1 bg-white px-5 text-base" onClick={() => go('library')}>Library</button>
      </div>
    </div>
  );
}
