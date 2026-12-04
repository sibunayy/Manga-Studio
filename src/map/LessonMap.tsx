import { useEffect, useState } from 'react';
import { UNITS } from '../curriculum/units';
import type { Lesson } from '../curriculum/types';
import { listAttempts } from '../library/db';
import { summaries } from '../library/history';
import { ChevronLeftIcon } from '../ui/icons';

type State = 'Not started' | 'Practised' | 'Got it';

const BADGE: Record<State, string> = {
  'Not started': 'bg-raised text-mist',
  Practised: 'bg-azure/20 text-azure',
  'Got it': 'bg-mint/20 text-mint',
};

export function LessonMap({ onStart, onBack }: { onStart: (l: Lesson) => void; onBack: () => void }) {
  const [states, setStates] = useState<Record<string, State>>({});
  useEffect(() => {
    listAttempts().catch(() => []).then((all) => {
      const m: Record<string, State> = {};
      for (const s of summaries(all)) if (m[s.lessonId] !== 'Got it') m[s.lessonId] = s.verdict === 'got-it' ? 'Got it' : 'Practised';
      setStates(m);
    });
  }, []);

  return (
    <div className="h-full overflow-y-auto px-6 pb-28 pt-5">
      <div className="mb-6 flex items-center gap-4">
        <button className="pill pill-soft pl-3" onClick={onBack}>
          <ChevronLeftIcon />
          Back
        </button>
        <h1 className="text-[34px] font-bold tracking-tight">Lesson map</h1>
      </div>
      {UNITS.map((u) => (
        <section key={u.unit} className="mb-9">
          <h2 className="mb-3 text-xl font-bold tracking-tight">Unit {u.unit}: {u.title}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
            {u.lessons.map((l) => {
              const st = states[l.id] ?? 'Not started';
              return (
                <button key={l.id} className="flex min-h-28 flex-col items-start justify-between gap-3 rounded-[24px] bg-card p-5 text-left active:bg-raised" onClick={() => onStart(l)}>
                  <span className="text-[19px] font-semibold leading-tight">{l.title}</span>
                  <span className={`rounded-full px-3 py-1 text-[13px] ${BADGE[st]}`}>{st}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
