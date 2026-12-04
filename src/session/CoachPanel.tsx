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
        <ol className="list-decimal space-y-2.5 pl-5 text-[17px] leading-relaxed marker:font-bold">
          {lesson.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="mt-5 border-l-[5px] border-blue bg-panel p-3 text-[15px] leading-relaxed">{lesson.tip}</p>
      </>
    );
  if (step === 'check')
    return <p className="text-[17px] leading-relaxed">Compare the dashed lines with your drawing. Where do they differ?</p>;
  if (step === 'selfcheck')
    return (
      <>
        <p className="mb-2 text-base font-bold">Ask yourself:</p>
        <ul className="list-disc space-y-2.5 pl-5 text-[17px] leading-relaxed">
          {lesson.rubric.map((r) => (
            <li key={r.id}>{r.text}</li>
          ))}
        </ul>
      </>
    );
  if (step === 'payoff') return <p className="text-[17px] leading-relaxed">{lesson.payoff}</p>;
  return <p className="text-base">Session saved to your library.</p>;
}

export function CoachPanel({ lesson, step, orientation }: { lesson: Lesson; step: SessionStep; orientation: 'landscape' | 'portrait' }) {
  const [open, setOpen] = useState(false);
  const current = stageIndex(step);

  const ticks = (
    <ol className={orientation === 'landscape' ? 'flex flex-col gap-1.5' : 'flex gap-1.5'} aria-label="Session progress">
      {STAGES.map((s, i) => (
        <li
          key={s.label}
          aria-current={i === current ? 'step' : undefined}
          className={`flex items-center gap-2.5 text-sm ${i === current ? 'font-bold text-sumi' : i < current ? 'text-sumi-2' : 'text-sumi-2/70'}`}
        >
          <span
            aria-hidden="true"
            className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 border-sumi text-[11px] leading-none ${i < current ? 'bg-sumi text-sheet' : i === current ? 'bg-blue' : 'bg-panel'}`}
          >
            {i < current ? '✓' : ''}
          </span>
          <span className={orientation === 'portrait' ? 'hidden min-[900px]:inline' : ''}>{s.label}</span>
        </li>
      ))}
    </ol>
  );

  const source = (
    <p className="text-sm text-sumi-2">
      Method: {lesson.method}.{' '}
      <a className="inline-block py-3 font-bold text-blue-deep underline" href={lesson.sourceUrl} target="_blank" rel="noreferrer">
        Read the source
      </a>
    </p>
  );

  if (orientation === 'landscape') {
    return (
      <aside data-testid="coach-panel" className="flex h-full w-[280px] shrink-0 flex-col gap-5 overflow-y-auto border-r-[3px] border-sumi bg-sheet p-5">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-[4px] bg-sumi px-2 py-1 text-sheet">Unit {lesson.unit}</span>
          <span className="rounded-[4px] border-2 border-blue-deep px-2 py-0.5 text-blue-deep">{lesson.skill}</span>
        </div>
        <h1 className="font-display text-[26px] leading-[1.1]">{lesson.title}</h1>
        {ticks}
        <div className="flex-1"><Body lesson={lesson} step={step} /></div>
        {source}
      </aside>
    );
  }

  return (
    <aside data-testid="coach-panel" className="relative z-30 h-16 shrink-0 border-b-[3px] border-sumi bg-sheet">
      <button
        className="flex h-16 w-full items-center justify-between gap-3 px-4 text-left"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="truncate font-display text-lg">{lesson.title}</span>
        {ticks}
        <span className="rounded-[4px] border-2 border-sumi px-2.5 py-1.5 text-sm">{open ? 'Hide' : 'Steps'}</span>
      </button>
      {open && (
        <div className="absolute inset-x-0 top-16 h-[calc(50vh-64px)] overflow-y-auto border-b-[3px] border-sumi bg-sheet px-4 pb-4 pt-3">
          <Body lesson={lesson} step={step} />
          <div className="mt-4">{source}</div>
        </div>
      )}
    </aside>
  );
}
