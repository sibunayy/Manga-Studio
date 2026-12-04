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
    <div className="grid h-full grid-cols-1 grid-rows-[minmax(0,2fr)_minmax(0,1fr)] gap-4 p-4 landscape:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] landscape:grid-rows-2">
      {next ? (
        <button
          aria-label={`${LABEL[next.reason]}: ${next.lesson.title}`}
          onClick={() => onStart(next.lesson)}
          className="panel ink-in relative col-span-1 flex flex-col justify-between overflow-hidden p-7 text-left landscape:row-span-2"
        >
          <span aria-hidden="true" className="tone tone-fade absolute inset-0" />
          <span aria-hidden="true" className="relative flex items-center gap-3 text-base">
            <span className="rounded-[4px] bg-sumi px-3 py-1.5 text-sheet">Unit {next.lesson.unit}</span>
            <span className="rounded-[4px] border-2 border-blue-deep bg-panel px-3 py-1.5 text-blue-deep">{next.lesson.skill}</span>
          </span>
          <span aria-hidden="true" className="relative max-w-[16ch] font-display text-[clamp(40px,7vw,84px)] leading-[1.02] tracking-tight">
            {next.lesson.title}
          </span>
          <span aria-hidden="true" className="relative flex flex-wrap items-center gap-4">
            <span className="btn btn-ink text-xl">{LABEL[next.reason]}</span>
            <span className="rounded-[4px] bg-panel/90 px-2 py-1 text-base text-sumi-2">about 20 minutes</span>
          </span>
        </button>
      ) : (
        <div className="panel ink-in" />
      )}
      <button onClick={() => go('map')} className="panel ink-in relative flex flex-col justify-end overflow-hidden p-6 text-left">
        <span aria-hidden="true" className="tone tone-fade tone-soft absolute inset-0" />
        <span aria-hidden="true" className="absolute inset-x-6 top-6 flex gap-2">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-8 flex-1 border-2 border-sumi ${i === 0 ? 'bg-blue' : ''}`} />
          ))}
        </span>
        <span className="font-display text-3xl">Lesson map</span>
      </button>
      <button onClick={() => go('library')} className="panel ink-in relative flex flex-col justify-end overflow-hidden p-6 text-left">
        <span aria-hidden="true" className="tone tone-fade tone-soft absolute inset-0" />
        <span aria-hidden="true" className="absolute inset-x-6 top-6 flex gap-2">
          <span className="h-16 flex-1 border-2 border-sumi bg-tone" />
          <span className="h-16 flex-1 border-2 border-sumi bg-panel" />
        </span>
        <span className="font-display text-3xl">Library</span>
      </button>
    </div>
  );
}
