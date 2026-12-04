import { useEffect, useState } from 'react';
import { nextLesson, type NextUp } from '../curriculum/progression';
import { listAttempts } from '../library/db';
import { summaries } from '../library/history';
import type { Lesson } from '../curriculum/types';
import type { Route } from '../App';
import { GridIcon, MapIcon } from '../ui/icons';

const LABEL: Record<NextUp['reason'], string> = { new: 'Continue', again: 'Try again', review: 'Review' };

export function TodayScreen({ onStart, go }: { onStart: (l: Lesson) => void; go: (r: Route) => void }) {
  const [next, setNext] = useState<NextUp | null>(null);
  useEffect(() => {
    listAttempts()
      .catch(() => [])
      .then((all) => setNext(nextLesson(summaries(all), Date.now())));
  }, []);

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between px-6 pt-5">
        <p className="text-[17px] font-bold tracking-tight">Manga Studio</p>
        <div className="flex gap-2">
          <button className="pill pill-soft" onClick={() => go('map')}>
            <MapIcon />
            Lesson map
          </button>
          <button className="pill pill-soft" onClick={() => go('library')}>
            <GridIcon />
            Library
          </button>
        </div>
      </header>
      <div className="flex flex-1 items-center justify-center p-6">
        {next && (
          <section className="w-full max-w-[720px] rounded-[36px] bg-card p-9 landscape:p-12">
            <p className="mb-3 text-lg text-mist">Today</p>
            <h1 className="text-[clamp(38px,6vw,60px)] font-bold leading-[1.05] tracking-tight">{next.lesson.title}</h1>
            <div className="mt-5 flex flex-wrap gap-2 text-[15px]">
              <span className="rounded-full bg-raised px-3.5 py-1.5">Unit {next.lesson.unit}</span>
              <span className="rounded-full bg-azure/20 px-3.5 py-1.5 text-azure">{next.lesson.skill}</span>
              <span className="rounded-full bg-raised px-3.5 py-1.5 text-mist">about 20 minutes</span>
            </div>
            <button className="pill pill-primary mt-10 !min-h-[64px] !px-10 !text-xl shadow-[0_8px_28px_rgba(61,139,255,0.4)]" onClick={() => onStart(next.lesson)}>
              {LABEL[next.reason]}: {next.lesson.title}
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
