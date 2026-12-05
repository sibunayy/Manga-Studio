import { useState } from 'react';
import { useDialog } from '../ui/useDialog';
import type { Lesson } from '../curriculum/types';
import { FigureSvg, type Stage } from '../figures/lessons';
import { CONTENT } from '../lesson/content';
import { photosFor } from '../lesson/photos';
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

type Tab = 'guide' | 'example' | 'sources';
const TABS: { id: Tab; label: string }[] = [
  { id: 'guide', label: 'Guide' },
  { id: 'example', label: 'Example' },
  { id: 'sources', label: 'Sources' },
];

function stageIndex(step: SessionStep): number {
  return STAGES.findIndex((s) => s.steps.includes(step));
}

function Figure({ lesson, stage, caption, onZoom }: { lesson: Lesson; stage: Stage; caption: string; onZoom: (f: { stage: Stage; caption: string }) => void }) {
  return (
    <button
      type="button"
      aria-label={`Enlarge figure: ${caption}`}
      onClick={() => onZoom({ stage, caption })}
      className="block w-full overflow-hidden rounded-chip bg-white text-left ring-1 ring-black/10 hover:ring-black/40 active:scale-[0.99]"
    >
      <FigureSvg lessonId={lesson.id} stage={stage} title={caption} />
    </button>
  );
}

function Guide({ lesson, step, onZoom }: { lesson: Lesson; step: SessionStep; onZoom: (f: { stage: Stage; caption: string }) => void }) {
  if (step === 'warmup') return <p className="text-[15px] leading-snug">{lesson.warmup}</p>;
  if (step === 'drill')
    return (
      <>
        <ol className="space-y-3">
          {lesson.steps.map((s, i) => (
            <li key={s} className="space-y-1.5">
              <p className="flex gap-2 text-[14.5px] leading-snug">
                <span aria-hidden="true" className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold text-snow">{i + 1}</span>
                <span>{s}</span>
              </p>
              <Figure lesson={lesson} stage={(i + 1) as Stage} caption={`Step ${i + 1}: ${s}`} onZoom={onZoom} />
            </li>
          ))}
        </ol>
        <p className="mt-3 rounded-chip bg-white/10 p-3 text-[13.5px] leading-snug">{lesson.tip}</p>
      </>
    );
  if (step === 'check') return <p className="text-[15px] leading-relaxed">Compare the dashed lines with your drawing. Where do they differ?</p>;
  if (step === 'selfcheck')
    return (
      <>
        <p className="mb-2 text-[15px] font-semibold">Ask yourself:</p>
        <ul className="list-disc space-y-2 pl-5 text-[14.5px] leading-snug marker:text-mist">
          {lesson.rubric.map((r) => (
            <li key={r.id}>{r.text}</li>
          ))}
        </ul>
      </>
    );
  if (step === 'payoff') return <p className="text-[15px] leading-relaxed">{lesson.payoff}</p>;
  return <p className="text-[15px]">Session saved to your library.</p>;
}

function Example({ lesson, onZoom }: { lesson: Lesson; onZoom: (f: { stage: Stage; caption: string }) => void }) {
  const c = CONTENT[lesson.id];
  return (
    <div className="space-y-3">
      <Figure lesson={lesson} stage="example" caption={`Annotated example: ${lesson.title}`} onZoom={onZoom} />
      <ol className="space-y-2">
        {c.notes.map((n, i) => (
          <li key={n} className="flex gap-2 text-[13.5px] leading-snug">
            <span aria-hidden="true" className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold text-snow">{i + 1}</span>
            <span>{n}</span>
          </li>
        ))}
      </ol>
      <RealWorld lessonId={lesson.id} />
    </div>
  );
}

function RealWorld({ lessonId }: { lessonId: string }) {
  const photos = photosFor(lessonId);
  if (photos.length === 0) return null;
  return (
    <section aria-label="In the real world" className="space-y-3 border-t border-white/15 pt-3">
      <h3 className="text-[13px] font-semibold uppercase tracking-wide text-white/70">In the real world</h3>
      {photos.map((p) => (
        <figure key={p.id} className="space-y-1.5">
          <img src={p.src} width={p.width} height={p.height} loading="lazy" decoding="async" alt={p.caption} className="w-full rounded-chip bg-white/10 object-contain" />
          <figcaption className="text-[13.5px] leading-snug">{p.caption}</figcaption>
          <p className="text-[11.5px] leading-snug text-white/60">
            {p.author}. <a href={p.page} target="_blank" rel="noreferrer" className="underline">{p.licence}</a>, via Wikimedia Commons.
          </p>
        </figure>
      ))}
    </section>
  );
}

function Sources({ lesson }: { lesson: Lesson }) {
  const c = CONTENT[lesson.id];
  return (
    <ul className="space-y-3">
      {c.refs.map((r) => (
        <li key={r.source} className="rounded-chip bg-white/10 p-3">
          <p className="text-[13.5px] font-semibold">{r.source}</p>
          <p className="text-[12.5px] text-white/70">{r.author}</p>
          <p className="mt-1.5 text-[13.5px] leading-snug">{r.takeaway}</p>
        </li>
      ))}
      <li className="text-[12.5px] leading-snug text-white/70">Method: {lesson.method}.</li>
    </ul>
  );
}

function Lightbox({ lesson, fig, onClose }: { lesson: Lesson; fig: { stage: Stage; caption: string }; onClose: () => void }) {
  const ref = useDialog(onClose);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={fig.caption} className="fade-in fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/70 p-6 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-[760px] overflow-hidden rounded-chip bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <FigureSvg lessonId={lesson.id} stage={fig.stage} title={fig.caption} />
      </div>
      <p className="max-w-[760px] text-center text-[15px] text-snow">{fig.caption}</p>
      <button type="button" data-autofocus className="pill h-11 px-6" onClick={onClose}>Close</button>
    </div>
  );
}

function Content({ lesson, step }: { lesson: Lesson; step: SessionStep }) {
  const [tab, setTab] = useState<Tab>('guide');
  const [zoom, setZoom] = useState<{ stage: Stage; caption: string } | null>(null);
  return (
    <>
      <div
        role="tablist"
        aria-label="Lesson sections"
        className="mb-3 flex gap-1 rounded-full bg-white/10 p-1"
        onKeyDown={(e) => {
          const i = TABS.findIndex((t) => t.id === tab);
          const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          const n = TABS[(i + d + TABS.length) % TABS.length].id;
          setTab(n);
          (e.currentTarget.querySelector(`#tab-${n}`) as HTMLElement | null)?.focus();
        }}
      >
        {TABS.map((t) => (
          <button key={t.id} id={`tab-${t.id}`} role="tab" aria-controls="lesson-tabpanel" tabIndex={tab === t.id ? 0 : -1} aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`h-11 flex-1 rounded-full text-[14px] font-semibold ${tab === t.id ? 'bg-white text-[#121214]' : 'text-white/80'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="lesson-tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'guide' && <Guide lesson={lesson} step={step} onZoom={setZoom} />}
        {tab === 'example' && <Example lesson={lesson} onZoom={setZoom} />}
        {tab === 'sources' && <Sources lesson={lesson} />}
      </div>
      {zoom && <Lightbox lesson={lesson} fig={zoom} onClose={() => setZoom(null)} />}
    </>
  );
}

export function CoachPanel({ lesson, step, orientation, dock }: { lesson: Lesson; step: SessionStep; orientation: 'landscape' | 'portrait'; dock: DockState }) {
  const [open, setOpen] = useState(false);
  const current = stageIndex(step);

  const ticks = (
    <ol className="flex gap-1" aria-label="Session progress">
      {STAGES.map((s, i) => (
        <li key={s.label} aria-current={i === current ? 'step' : undefined} className="flex-1" title={s.label}>
          <span className="sr-only">{s.label}{i < current ? ' (done)' : i === current ? ' (current)' : ''}</span>
          <span aria-hidden="true" className={`block h-1 rounded-full ${i < current ? 'bg-mint' : i === current ? 'bg-snow' : 'bg-white/20'}`} />
        </li>
      ))}
    </ol>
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
            ? 'absolute z-30 flex max-h-[96%] flex-col overflow-hidden rounded-surface bg-night/90 text-snow shadow-[0_14px_44px_rgba(0,0,0,0.35)] ring-1 ring-white/15'
            : `relative flex h-full shrink-0 flex-col overflow-hidden rounded-surface bg-night text-snow ring-1 ring-white/10 ${right ? 'order-last' : ''}`
        }
      >
        <button
          aria-label="Move panel"
          title="Drag to float or dock. Arrow keys dock left or right."
          className="flex h-12 shrink-0 cursor-grab items-center gap-2 px-4 text-left active:cursor-grabbing"
          style={{ touchAction: 'none' }}
          {...dock.gripProps}
        >
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-white/35" />
          <h1 className="min-w-0 flex-1 truncate text-[17px] font-bold tracking-tight">{lesson.title}</h1>
        </button>
        <div className="px-4 pb-2">{ticks}</div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-12 pt-1"><Content lesson={lesson} step={step} /></div>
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
    <aside data-testid="coach-panel" className="relative z-30 h-16 shrink-0 rounded-surface bg-card text-snow">
      <button
        className="group flex h-16 w-full items-center justify-between gap-3 px-5 text-left"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="truncate text-[19px] font-bold tracking-tight">{lesson.title}</span>
        <span className="w-24 shrink-0">{ticks}</span>
        <span className="rounded-full bg-raised px-3.5 py-2 text-sm group-hover:bg-hair">{open ? 'Hide' : 'Steps'}</span>
      </button>
      {open && (
        <div className="absolute inset-x-0 top-[68px] h-[calc(50vh-64px)] overflow-y-auto rounded-surface bg-card px-5 pb-4 pt-4 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
          <Content lesson={lesson} step={step} />
        </div>
      )}
    </aside>
  );
}
