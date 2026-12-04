import { useState } from 'react';
import type { Lesson } from '../curriculum/types';
import type { SessionStep } from './types';
import type { Dock } from './useCoachDock';

interface DockState {
  dock: Dock;
  x: number;
  y: number;
  w: number;
  h: number | null;
  gripProps: React.HTMLAttributes<HTMLElement>;
  resizeProps: React.HTMLAttributes<HTMLElement>;
}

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
  if (step === 'warmup') return <p className="text-[15px] leading-snug">{lesson.warmup}</p>;
  if (step === 'drill')
    return (
      <>
        <ol className="list-decimal space-y-2 pl-5 text-[15px] leading-relaxed marker:text-mist">
          {lesson.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="mt-4 rounded-2xl bg-raised/80 p-3 text-[14px] leading-snug text-snow/90">{lesson.tip}</p>
      </>
    );
  if (step === 'check')
    return <p className="text-[15px] leading-relaxed">Compare the dashed lines with your drawing. Where do they differ?</p>;
  if (step === 'selfcheck')
    return (
      <>
        <p className="mb-2 text-[15px] font-semibold">Ask yourself:</p>
        <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed marker:text-mist">
          {lesson.rubric.map((r) => (
            <li key={r.id}>{r.text}</li>
          ))}
        </ul>
      </>
    );
  if (step === 'payoff') return <p className="text-[15px] leading-relaxed">{lesson.payoff}</p>;
  return <p className="text-[15px]">Session saved to your library.</p>;
}

export function CoachPanel({ lesson, step, orientation, dock }: { lesson: Lesson; step: SessionStep; orientation: 'landscape' | 'portrait'; dock: DockState }) {
  const [open, setOpen] = useState(false);
  const current = stageIndex(step);

  const ticks = (
    <ol className={orientation === 'landscape' ? 'flex flex-col gap-2' : 'flex gap-1.5'} aria-label="Session progress">
      {STAGES.map((s, i) => (
        <li
          key={s.label}
          aria-current={i === current ? 'step' : undefined}
          className={`flex items-center gap-2.5 text-[13px] ${i === current ? 'font-semibold text-snow' : 'text-mist'}`}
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
    const floating = dock.dock === 'float';
    const right = dock.dock === 'right';
    return (
      <aside
        data-testid="coach-panel"
        data-dock={dock.dock}
        style={{ width: dock.w, ...(floating ? { left: dock.x, top: dock.y, height: dock.h ?? undefined } : null) }}
        className={
          floating
            ? 'absolute z-30 flex max-h-[96%] flex-col overflow-hidden rounded-[22px] bg-card/85 text-snow shadow-[0_14px_44px_rgba(0,0,0,0.45)] ring-1 ring-white/10 backdrop-blur-xl'
            : `relative flex h-full shrink-0 flex-col overflow-hidden rounded-[22px] bg-card/90 text-snow ring-1 ring-white/5 backdrop-blur-xl ${right ? 'order-last' : ''}`
        }
      >
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 pb-12 pt-1">
          <button
            aria-label="Move panel"
            title="Drag to float or dock. Arrow keys dock left or right."
            className="-mx-4 flex h-11 shrink-0 cursor-grab items-center justify-center active:cursor-grabbing"
            style={{ touchAction: 'none' }}
            {...dock.gripProps}
          >
            <span aria-hidden="true" className="h-1.5 w-10 rounded-full bg-white/30" />
          </button>
          <div className="flex flex-wrap gap-1.5 text-[12px]">
            <span className="rounded-full bg-raised/80 px-2.5 py-0.5">Unit {lesson.unit}</span>
            <span className="rounded-full bg-azure/20 px-2.5 py-0.5 text-azure">{lesson.skill}</span>
          </div>
          <h1 className="text-[21px] font-bold leading-tight tracking-tight">{lesson.title}</h1>
          {ticks}
          <div className="flex-1"><Body lesson={lesson} step={step} /></div>
          {source}
        </div>
        <button
          aria-label="Resize panel"
          title="Drag to resize. Arrow keys also resize."
          className={`absolute bottom-0 flex h-11 w-11 items-end p-2 ${right ? 'left-0 cursor-nesw-resize justify-start' : 'right-0 cursor-nwse-resize justify-end'}`}
          style={{ touchAction: 'none' }}
          {...dock.resizeProps}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 text-white/45" style={right ? { transform: 'scaleX(-1)' } : undefined} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M14 5L5 14M14 10l-4 4" />
          </svg>
        </button>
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
