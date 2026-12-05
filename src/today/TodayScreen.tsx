import { useMemo } from 'react';
import { nextLesson, type NextUp } from '../curriculum/progression';
import { LOCKED_UNITS, UNITS, lessonById } from '../curriculum/units';
import type { Draft } from '../library/db';
import { useAttempts } from '../library/useAttempts';
import { LoadError, Skeleton } from '../ui/LoadStates';
import { summaries } from '../library/history';
import type { Lesson } from '../curriculum/types';
import { FigureSvg } from '../figures/lessons';

const LABEL: Record<NextUp['reason'], string> = { new: 'Continue', again: 'Try again', review: 'Review' };

function ago(t: number): string {
  const mins = Math.max(1, Math.round((Date.now() - t) / 60_000));
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  return hrs < 24 ? `${hrs} h ago` : `${Math.round(hrs / 24)} days ago`;
}

export function TodayScreen({ onStart, draft, onResume, onOpenPath }: { onStart: (l: Lesson) => void; draft: Draft | null; onResume: () => void; onOpenPath: () => void }) {
  const lib = useAttempts();
  const all = lib.status === 'ready' ? lib.attempts : null;
  const { next, done } = useMemo(() => {
    if (!all) return { next: null, done: new Set<string>() };
    const s = summaries(all);
    return { next: nextLesson(s, Date.now()), done: new Set(s.filter((x) => x.verdict === 'got-it').map((x) => x.lessonId)) };
  }, [all]);
  const draftLesson = draft ? lessonById(draft.lessonId) : undefined;

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-5 pb-28 pt-6 landscape:px-6">
      <div>
        <h1 className="text-[34px] font-bold tracking-tight">Today</h1>
        <span aria-hidden="true" className="ink-rule mt-1 text-mist" />
      </div>

      {draftLesson && (
        <section aria-label="Unfinished drawing" className="flex items-center justify-between gap-4 rounded-surface bg-raised p-5 ring-1 ring-white/10">
          <div>
            <p className="text-[17px] font-semibold">Pick up where you left off</p>
            <p className="text-[15px] text-mist">{draftLesson.title}, saved {ago(draft!.savedAt)}</p>
          </div>
          <button className="pill pill-primary !min-h-[56px] !px-8" onClick={onResume}>Resume drawing</button>
        </section>
      )}

      {lib.status === 'loading' && (
        <div aria-busy="true">
          <Skeleton className="grid gap-4" blocks={['h-64 landscape:h-72', 'h-28']} />
        </div>
      )}

      {lib.status === 'error' && (
        <LoadError what="your progress" onRetry={lib.retry}>
          <button className="pill pill-soft !min-h-[52px]" onClick={onOpenPath}>Pick a lesson</button>
        </LoadError>
      )}

      {next && (
        <section className="grid gap-6 rounded-surface bg-card p-5 landscape:grid-cols-[1fr_minmax(280px,380px)] landscape:p-8">
          <div className="flex flex-col justify-between gap-6">
            <div>
              <p className="mb-2 text-[15px] text-mist">Next lesson · Unit {next.lesson.unit}</p>
              <h2 className="text-[clamp(32px,5vw,48px)] font-bold leading-[1.05] tracking-tight">{next.lesson.title}</h2>
              <p className="mt-3 text-[17px] text-mist">{next.lesson.skill}</p>
            </div>
            <button className={`pill ${draftLesson ? 'pill-soft' : 'pill-primary'} !min-h-[60px] !px-5 !text-[17px] w-full whitespace-nowrap landscape:w-auto landscape:self-start landscape:!px-9 landscape:!text-lg`} aria-label={`${LABEL[next.reason]}: ${next.lesson.title}`} onClick={() => onStart(next.lesson)}>
              {LABEL[next.reason]}
            </button>
          </div>
          <div className="overflow-hidden rounded-chip bg-white">
            <FigureSvg lessonId={next.lesson.id} stage={3} title={`Example: ${next.lesson.title}`} />
          </div>
        </section>
      )}

      {all && <section aria-label="Your path">
        <h2 className="mb-3 text-[17px] font-bold">Your path</h2>
        <ul className="grid gap-3 landscape:grid-cols-4">
          {UNITS.map((u) => {
            const n = u.lessons.filter((l) => done.has(l.id)).length;
            return (
              <li key={u.unit} className="rounded-surface bg-card p-4">
                <p className="text-[15px] font-semibold">Unit {u.unit}: {u.title}</p>
                <div className="mt-3 flex gap-1" aria-hidden="true">
                  {u.lessons.map((l) => (
                    <span key={l.id} className={`h-1.5 flex-1 rounded-full ${done.has(l.id) ? 'bg-mint' : 'bg-white/15'}`} />
                  ))}
                </div>
                <p className="mt-2 text-[13px] text-mist">{n} of {u.lessons.length} got it</p>
              </li>
            );
          })}
          {LOCKED_UNITS.map((u) => (
            <li key={u.unit} className="rounded-[22px] bg-card/60 p-4">
              <p className="text-[15px] font-semibold text-mist">Unit {u.unit}: {u.title}</p>
              <div className="mt-3 flex gap-1" aria-hidden="true">
                {u.lessons.map((l) => <span key={l.id} className="h-1.5 flex-1 rounded-full bg-white/10" />)}
              </div>
              <p className="mt-2 text-[13px] text-mist">Coming soon</p>
            </li>
          ))}
        </ul>
      </section>}
    </div>
  );
}
