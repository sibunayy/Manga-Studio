import { useEffect, useState } from 'react';
import { UNITS } from '../curriculum/units';
import type { Lesson } from '../curriculum/types';
import { listAttempts } from '../library/db';
import { summaries } from '../library/history';

type State = 'Not started' | 'Practised' | 'Got it';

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
    <div className="h-full overflow-y-auto p-6">
      <button className="mb-4 h-12 rounded-xl border border-chrome-1 bg-white px-5 text-base" onClick={onBack}>Back</button>
      {UNITS.map((u) => (
        <section key={u.unit} className="mb-8">
          <h2 className="mb-3 text-lg font-medium">Unit {u.unit}: {u.title}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
            {u.lessons.map((l) => {
              const st = states[l.id] ?? 'Not started';
              return (
                <button key={l.id} className="flex min-h-16 flex-col items-start rounded-xl border border-chrome-1 bg-white p-4 text-left" onClick={() => onStart(l)}>
                  <span className="text-base">{l.title}</span>
                  <span className="text-sm text-chrome-2">{st}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
