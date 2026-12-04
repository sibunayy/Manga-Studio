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
  if (step === 'warmup') return <p className="text-[17px] leading-relaxed">{lesson.warmup}</p>;
  if (step === 'drill')
    return (
      <>
        <ol className="list-decimal space-y-2.5 pl-5 text-[17px] leading-relaxed marker:text-mist">
          {lesson.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="mt-5 rounded-2xl bg-raised p-4 text-[15px] leading-relaxed text-snow/90">{lesson.tip}</p>
      </>
    );
  if (step === 'check')
    return <p className="text-[17px] leading-relaxed">Compare the dashed lines with your drawing. Where do they differ?</p>;
  if (step === 'selfcheck')
    return (
      <>
        <p className="mb-2 text-[17px] font-semibold">Ask yourself:</p>
        <ul className="list-disc space-y-2.5 pl-5 text-[17px] leading-relaxed marker:text-mist">
          {lesson.rubric.map((r) => (
            <li key={r.id}>{r.text}</li>
          ))}
        </ul>
      </>
    );
  if (step === 'payoff') return <p className="text-[17px] leading-relaxed">{lesson.payoff}</p>;
  return <p className="text-[17px]">Session saved to your library.</p>;
}

export function CoachPanel({ lesson, step, orientation }: { lesson: Lesson; step: SessionStep; orientation: 'landscape' | 'portrait' }) {
  const [open, setOpen] = useState(false);
  const current = stageIndex(step);

  const ticks = (
    <ol className={orientation === 'landscape' ? 'flex flex-col gap-2' : 'flex gap-1.5'} aria-label="Session progress">
      {STAGES.map((s, i) => (
        <li
          key={s.label}
          aria-current={i === current ? 'step' : undefined}
          className={`flex items-center gap-2.5 text-[14px] ${i === current ? 'font-semibold text-snow' : 'text-mist'}`}
        >
          <span
            aria-hidden="true"
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] leading-none ${i < current ? 'bg-mint text-night' : i === current ? 'bg-azure ring-4 ring-azure/25' : 'bg-raised'}`}
          >
            {i < current ? '✓' : ''}
          </span>
          <span className={orientation === 'portrait' ? 'hidden min-[900px]:inline' : ''}>{s.label}</span>
        </li>
      ))}
    </ol>
  );

  const source = (
    <p className="text-sm text-mist">
      Method: {lesson.method}.{' '}
      <a className="inline-block py-3 text-azure underline" href={lesson.sourceUrl} target="_blank" rel="noreferrer">
        Read the source
      </a>
    </p>
  );

  if (orientation === 'landscape') {
    return (
      <aside data-testid="coach-panel" className="flex h-full w-[280px] shrink-0 flex-col gap-5 overflow-y-auto rounded-[22px] bg-card p-5 text-snow">
        <div className="flex flex-wrap gap-2 text-[13px]">
          <span className="rounded-full bg-raised px-3 py-1">Unit {lesson.unit}</span>
          <span className="rounded-full bg-azure/20 px-3 py-1 text-azure">{lesson.skill}</span>
        </div>
        <h1 className="text-[26px] font-bold leading-tight tracking-tight">{lesson.title}</h1>
        {ticks}
        <div className="flex-1"><Body lesson={lesson} step={step} /></div>
        {source}
      </aside>
    );
  }

  return (
    <aside data-testid="coach-panel" className="relative z-30 h-16 shrink-0 rounded-[20px] bg-card text-snow">
      <button
        className="flex h-16 w-full items-center justify-between gap-3 px-5 text-left"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="truncate text-[19px] font-bold tracking-tight">{lesson.title}</span>
        {ticks}
        <span className="rounded-full bg-raised px-3.5 py-2 text-sm">{open ? 'Hide' : 'Steps'}</span>
      </button>
      {open && (
        <div className="absolute inset-x-0 top-[68px] h-[calc(50vh-64px)] overflow-y-auto rounded-[20px] bg-card px-5 pb-4 pt-4 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
          <Body lesson={lesson} step={step} />
          <div className="mt-4">{source}</div>
        </div>
      )}
    </aside>
  );
}
