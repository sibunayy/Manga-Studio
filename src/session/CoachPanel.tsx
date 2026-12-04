import { useState } from 'react';
import type { Lesson } from '../curriculum/types';
import type { SessionStep } from './types';

const STAGES: { label: string; steps: SessionStep[] }[] = [
  { label: 'Warm-up', steps: ['warmup'] },
  { label: 'Drill', steps: ['drill'] },
  { label: 'Check', steps: ['check', 'selfcheck'] },
  { label: 'Payoff', steps: ['payoff', 'done'] },
];

function stageIndex(step: SessionStep): number {
  return STAGES.findIndex((s) => s.steps.includes(step));
}

function Body({ lesson, step }: { lesson: Lesson; step: SessionStep }) {
  if (step === 'warmup') return <p className="text-base leading-relaxed">{lesson.warmup}</p>;
  if (step === 'drill')
    return (
      <>
        <ol className="list-decimal space-y-2 pl-5 text-base leading-relaxed">
          {lesson.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="mt-4 rounded-lg bg-white/60 p-3 text-sm leading-relaxed text-chrome-3">{lesson.tip}</p>
      </>
    );
  if (step === 'check')
    return <p className="text-base leading-relaxed">Compare the dashed lines with your drawing. Where do they differ?</p>;
  if (step === 'selfcheck')
    return (
      <>
        <p className="mb-2 text-base">Ask yourself:</p>
        <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed">
          {lesson.rubric.map((r) => (
            <li key={r.id}>{r.text}</li>
          ))}
        </ul>
      </>
    );
  if (step === 'payoff') return <p className="text-base leading-relaxed">{lesson.payoff}</p>;
  return <p className="text-base">Session saved to your library.</p>;
}

export function CoachPanel({ lesson, step, orientation }: { lesson: Lesson; step: SessionStep; orientation: 'landscape' | 'portrait' }) {
  const [open, setOpen] = useState(false);
  const current = stageIndex(step);

  const ticks = (
    <ol className="flex gap-2" aria-label="Session progress">
      {STAGES.map((s, i) => (
        <li
          key={s.label}
          aria-current={i === current ? 'step' : undefined}
          className={`rounded-full px-2 py-1 text-xs ${i < current ? 'bg-chrome-1 text-chrome-3' : i === current ? 'bg-ink text-paper' : 'text-chrome-2'}`}
        >
          {i < current ? '✓ ' : ''}
          {s.label}
        </li>
      ))}
    </ol>
  );

  const source = (
    <p className="text-sm text-chrome-2">
      Method: {lesson.method}.{' '}
      <a className="inline-block py-3 text-chrome-3 underline" href={lesson.sourceUrl} target="_blank" rel="noreferrer">
        Read the source
      </a>
    </p>
  );

  if (orientation === 'landscape') {
    return (
      <aside data-testid="coach-panel" className="flex h-full w-[280px] shrink-0 flex-col gap-4 overflow-y-auto border-r border-chrome-1 bg-paper p-5">
        <p className="text-sm text-chrome-2">Unit {lesson.unit} · {lesson.skill}</p>
        <h1 className="text-xl font-medium">{lesson.title}</h1>
        {ticks}
        <div className="flex-1"><Body lesson={lesson} step={step} /></div>
        {source}
      </aside>
    );
  }

  return (
    <aside
      data-testid="coach-panel"
      className="relative z-30 shrink-0 overflow-hidden border-b border-chrome-1 bg-paper"
      style={{ height: open ? '50vh' : 64 }}
    >
      <button
        className="flex h-16 w-full items-center justify-between gap-3 px-4 text-left"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="truncate text-base font-medium">{lesson.title}</span>
        {ticks}
        <span className="text-sm text-chrome-2">{open ? 'Hide' : 'Steps'}</span>
      </button>
      {open && (
        <div className="h-[calc(50vh-64px)] overflow-y-auto px-4 pb-4">
          <Body lesson={lesson} step={step} />
          <div className="mt-4">{source}</div>
        </div>
      )}
    </aside>
  );
}
