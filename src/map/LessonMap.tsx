import { useEffect, useState } from 'react';
import { UNITS } from '../curriculum/units';
import type { Lesson } from '../curriculum/types';
import { listAttempts } from '../library/db';
import { summaries } from '../library/history';

type State = 'Not started' | 'Practised' | 'Got it';

function Mark({ state }: { state: State }) {
  if (state === 'Got it')
    return (
      <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8 shrink-0">
        <circle cx="16" cy="16" r="13" fill="none" stroke="#E2342B" strokeWidth="3" />
        <path d="M9.5 16.5 L14 21 L22.5 11" fill="none" stroke="#E2342B" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return (
    <span aria-hidden="true" className={`relative h-8 w-8 shrink-0 overflow-hidden border-2 border-sumi ${state === 'Practised' ? '' : 'bg-panel'}`}>
      {state === 'Practised' && <span className="tone absolute inset-0 opacity-70" />}
    </span>
  );
}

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
    <div className="h-full overflow-y-auto p-5">
      <button className="btn btn-line mb-6" onClick={onBack}>Back</button>
      {UNITS.map((u) => (
        <section key={u.unit} className="mb-10">
          <h2 className="mb-4 flex items-end gap-4 border-b-[3px] border-sumi pb-3">
            <span className="rounded-[4px] bg-sumi px-3 py-1.5 text-base text-sheet">Unit {u.unit}</span>
            <span className="font-display text-3xl leading-none">{u.title}</span>
          </h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
            {u.lessons.map((l) => {
              const st = states[l.id] ?? 'Not started';
              return (
                <button key={l.id} className="panel flex min-h-24 items-start justify-between gap-3 p-4 text-left" onClick={() => onStart(l)}>
                  <span className="flex flex-col gap-1">
                    <span className="text-lg font-bold leading-tight">{l.title}</span>
                    <span className={`text-sm ${st === 'Got it' ? 'text-pen-deep' : 'text-sumi-2'}`}>{st}</span>
                  </span>
                  <Mark state={st} />
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
