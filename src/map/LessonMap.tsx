import { useMemo, useState } from 'react';
import { useDialog } from '../ui/useDialog';
import { LOCKED_UNITS, UNITS } from '../curriculum/units';
import type { Lesson } from '../curriculum/types';
import { useAttempts } from '../library/useAttempts';
import { LoadError } from '../ui/LoadStates';
import { summaries } from '../library/history';
import { FigureSvg } from '../figures/lessons';
import { CONTENT } from '../lesson/content';

type State = 'Not started' | 'Practised' | 'Got it';

const BADGE: Record<State, string> = {
  'Not started': 'bg-raised text-mist',
  Practised: 'bg-white/12 text-snow',
  'Got it': 'bg-mint/20 text-mint',
};

export function LessonMap({ onStart }: { onStart: (l: Lesson) => void }) {
  const [open, setOpen] = useState<Lesson | null>(null);
  const lib = useAttempts();
  const all = lib.status === 'ready' ? lib.attempts : null;
  // null while loading or after a failed read: badges are left out rather than showing everything as "Not started"
  const states = useMemo(() => {
    if (!all) return null;
    const m: Record<string, State> = {};
    for (const s of summaries(all)) if (m[s.lessonId] !== 'Got it') m[s.lessonId] = s.verdict === 'got-it' ? 'Got it' : 'Practised';
    return m;
  }, [all]);

  return (
    <div className="h-full overflow-y-auto px-6 pb-28 pt-5">
      <div className="mb-6 flex items-center gap-4">
        <div>
          <h1 className="text-[34px] font-bold tracking-tight">Path</h1>
          <span aria-hidden="true" className="ink-rule mt-1 text-mist" />
        </div>
      </div>
      {lib.status === 'error' && (
        <div className="mb-8">
          <LoadError what="your progress" onRetry={lib.retry} />
        </div>
      )}
      {UNITS.map((u) => (
        <section key={u.unit} className="mb-9">
          <h2 className="mb-3 text-xl font-bold tracking-tight">Unit {u.unit}: {u.title}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
            {u.lessons.map((l) => {
              const st = states ? (states[l.id] ?? 'Not started') : null;
              return (
                <button key={l.id} className="flex min-h-28 flex-col items-start justify-between gap-3 rounded-surface bg-card p-5 text-left hover:bg-raised active:bg-raised" onClick={() => setOpen(l)}>
                  <span className="text-[19px] font-semibold leading-tight">{l.title}</span>
                  {st ? (
                    <span className={`rounded-chip px-3 py-1 text-[13px] ${BADGE[st]}`}>{st}</span>
                  ) : (
                    <span aria-hidden="true" className={`h-[26px] w-24 rounded-full bg-raised ${lib.status === 'loading' ? 'skeleton-wait' : 'opacity-0'}`} />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}
      {LOCKED_UNITS.map((u) => (
        <section key={u.unit} className="mb-9" aria-label={`Unit ${u.unit}: ${u.title}, coming soon`}>
          <h2 className="mb-3 flex items-center gap-3 text-xl font-bold tracking-tight text-mist">
            Unit {u.unit}: {u.title}
            <span className="rounded-full bg-raised px-3 py-1 text-[13px] font-normal">Coming soon</span>
          </h2>
          <ul className="flex flex-wrap gap-2">
            {u.lessons.map((l) => (
              <li key={l.id} className="rounded-full bg-card px-4 py-2 text-[15px] text-mist">{l.title}</li>
            ))}
          </ul>
        </section>
      ))}
      {open && <Preview lesson={open} state={states ? (states[open.id] ?? 'Not started') : null} onClose={() => setOpen(null)} onStart={onStart} />}
    </div>
  );
}

function Preview({ lesson: open, state, onClose, onStart }: { lesson: Lesson; state: State | null; onClose: () => void; onStart: (l: Lesson) => void }) {
  const ref = useDialog(onClose);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="preview-title" className="fade-in fixed inset-0 z-[60] flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm landscape:items-center" onClick={onClose}>
      <div className="w-full max-w-[560px] rounded-surface bg-card p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-[14px] text-mist">Unit {open.unit}{state ? ` · ${state}` : ''}</p>
        <h2 id="preview-title" className="mt-1 text-[28px] font-bold tracking-tight">{open.title}</h2>
        {open.skill.toLowerCase() !== open.title.toLowerCase() && <p className="mt-1 text-[16px] text-mist">{open.skill}</p>}
        <div className="mt-4 overflow-hidden rounded-chip bg-white">
          <FigureSvg lessonId={open.id} stage={3} title={`Example: ${open.title}`} />
        </div>
        <p className="mt-3 text-[15px] leading-snug">{CONTENT[open.id]?.refs[0]?.takeaway}</p>
        <div className="mt-5 flex gap-3">
          <button className="pill pill-soft !min-h-[56px] flex-1" onClick={onClose}>Not now</button>
          <button data-autofocus className="pill pill-primary !min-h-[56px] flex-[2]" onClick={() => onStart(open)}>Start {open.title}</button>
        </div>
      </div>
    </div>
  );
}
