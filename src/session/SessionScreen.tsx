import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { DrawingCanvas, type DrawingCanvasHandle } from '../canvas/DrawingCanvas';
const ReferenceWindow = lazy(() => import('../reference/ReferenceWindow').then((m) => ({ default: m.ReferenceWindow })));
import { constructionLines } from '../reference/construction';
import { fitOverlay } from '../check/fitOverlay';
import { CheckOverlay } from '../check/CheckOverlay';
import { CoachPanel } from './CoachPanel';
import { AttemptsDrawer } from './AttemptsDrawer';
import type { Stroke, Tool } from '../canvas/strokes';
import { DEFAULT_TONE, INK_COLOR, toneToolsFor, usedPaint } from '../canvas/palette';
import { PalettePanel, type FillMode } from './PalettePanel';
import { ToneCheck } from './ToneCheck';
import { useSession } from './useSession';
import { listAttempts } from '../library/db';
import { summaries } from '../library/history';
import { scaffoldStrength } from '../curriculum/progression';
import { useCoachDock } from './useCoachDock';
import { PillSlider } from '../ui/PillSlider';
import { ChevronLeftIcon, EraserIcon, FillIcon, PencilIcon, RedoIcon, ToneIcon, UndoIcon } from '../ui/icons';
import { DEFAULT_SIZE_SLIDER, opacityFromSlider, sizeFromSlider } from '../canvas/brush';

function useOrientation(): 'landscape' | 'portrait' {
  const get = (): 'landscape' | 'portrait' => (window.innerWidth > window.innerHeight ? 'landscape' : 'portrait');
  const [o, setO] = useState(get);
  useEffect(() => {
    const on = () => setO(get());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return o;
}

const AUTOSAVE_MS = 5000;

const primary = 'pill pill-primary shadow-[0_6px_20px_rgba(61,139,255,0.35)]';
const secondary = 'pill glass min-h-[52px] px-6 text-[17px]';

interface BrushSliders {
  size: number;
  opacity: number;
}
const START: Record<Tool, BrushSliders> = {
  pencil: { size: DEFAULT_SIZE_SLIDER, opacity: 1 },
  eraser: { size: DEFAULT_SIZE_SLIDER, opacity: 1 },
  tone: { size: 0.6, opacity: 1 },
  fill: { size: DEFAULT_SIZE_SLIDER, opacity: 1 },
};

declare global {
  interface Window {
    __sessionRenders?: number;
  }
}

/**
 * Only what the screen draws. The reference camera changes every frame of a rotation, so it is
 * read only on the check step, where the overlay follows it; elsewhere a rotation renders nothing here.
 */
function useSessionView() {
  return useSession(
    useShallow((st) => ({
      lesson: st.lesson,
      step: st.step,
      strokes: st.strokes,
      reference: st.reference,
      overlayCamera: st.step === 'check' ? st.camera : null,
      error: st.error,
      saving: st.saving,
      savedCount: st.savedCount,
      setStrokes: st.setStrokes,
      setCamera: st.setCamera,
      setReference: st.setReference,
      next: st.next,
      check: st.check,
      verdict: st.verdict,
      finish: st.finish,
    })),
  );
}

export function SessionScreen({ onExit }: { onExit: () => void }) {
  const s = useSessionView();
  if (typeof window !== 'undefined') window.__sessionRenders = (window.__sessionRenders ?? 0) + 1;
  const orientation = useOrientation();
  const canvas = useRef<DrawingCanvasHandle>(null);
  const area = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const coachDock = useCoachDock(stage);
  const [tool, setTool] = useState<Tool>('pencil');
  const [sliders, setSliders] = useState(START);
  const [color, setColor] = useState(INK_COLOR);
  const [toneLevel, setToneLevel] = useState(DEFAULT_TONE);
  const [fillMode, setFillMode] = useState<FillMode>('flat');
  const [grey, setGrey] = useState(false);
  const [redo, setRedo] = useState<Stroke[]>([]);
  const [ghost, setGhost] = useState<Stroke[] | null>(null);
  const ghostLayers = useMemo(() => (ghost ? [ghost] : []), [ghost]);

  useEffect(() => {
    const id = setInterval(() => void useSession.getState().persistDraft(), AUTOSAVE_MS);
    const onHide = () => {
      if (document.visibilityState === 'hidden') void useSession.getState().persistDraft();
    };
    const onPageHide = () => void useSession.getState().persistDraft();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
      void useSession.getState().persistDraft();
    };
  }, []);

  useEffect(() => setRedo([]), [s.step]);

  // The guide fades as this lesson is passed again. Until the history loads, show the full guide.
  const lessonId = s.lesson?.id;
  const [strength, setStrength] = useState(1);
  useEffect(() => {
    if (!lessonId) return;
    let live = true;
    listAttempts({ lessonId }).then(
      (all) => live && setStrength(scaffoldStrength(summaries(all), lessonId)),
      () => {},
    );
    return () => { live = false; };
  }, [lessonId]);

  const sl = sliders[tool];
  const brush = useMemo(() => ({ size: sizeFromSlider(sl.size), opacity: opacityFromSlider(sl.opacity) }), [sl.size, sl.opacity]);
  const paint = useMemo(() => ({ color, tone: tool === 'tone' || fillMode === 'tone' ? toneLevel : undefined }), [color, toneLevel, tool, fillMode]);
  const used = useMemo(() => usedPaint(s.strokes), [s.strokes]);
  const setSlider = (k: keyof BrushSliders) => (v: number) => setSliders((all) => ({ ...all, [tool]: { ...all[tool], [k]: v } }));
  const draw = (next: Stroke[]) => {
    setRedo([]);
    s.setStrokes(next);
  };
  const undo = () => {
    const last = s.strokes[s.strokes.length - 1];
    if (!last) return;
    setRedo((r) => [...r, last]);
    s.setStrokes(s.strokes.slice(0, -1));
  };
  const redoOne = () => {
    const back = redo[redo.length - 1];
    if (!back) return;
    setRedo((r) => r.slice(0, -1));
    s.setStrokes([...s.strokes, back]);
  };

  const overlay = useMemo(() => {
    if (s.step !== 'check' || !s.reference || !s.lesson) return [];
    const r = area.current?.getBoundingClientRect();
    const unit = r ? Math.min(r.width, r.height) : 1;
    const page = r ? { w: r.width / unit, h: r.height / unit } : { w: 1, h: 1 };
    const lines = constructionLines(s.reference, { light: s.lesson.lightRequired, camera: s.overlayCamera ?? undefined });
    return fitOverlay(lines, s.strokes, page);
  }, [s.step, s.reference, s.lesson, s.overlayCamera, s.strokes]);

  if (!s.lesson) return null;
  // Both renders start now, while the canvas is mounted. A save can outlive this screen, and a second render started later would find the canvas gone.
  const images = async () => {
    const c = canvas.current!;
    const [png, thumb] = await Promise.all([c.toPng(), c.toPng(320)]);
    return { png, thumb };
  };
  // Close waits for a save in flight, and stays put if it failed so the drawing is not lost.
  const close = async () => {
    if (await useSession.getState().whenSaved()) onExit();
  };
  const drawing = s.step === 'warmup' || s.step === 'drill' || s.step === 'payoff';
  const toneTools = toneToolsFor(s.lesson.unit, window.location.search);
  const activeTool: Tool = toneTools ? tool : tool === 'tone' || tool === 'fill' ? 'pencil' : tool;
  const tonePanel = drawing && toneTools && (tool === 'tone' || tool === 'fill');

  let actions: React.ReactNode;
  switch (s.step) {
    case 'warmup':
      actions = <button className={primary} onClick={s.next}>Start drill</button>;
      break;
    case 'drill':
      actions = <button className={primary} onClick={s.check}>Check</button>;
      break;
    case 'check':
      actions = <button className={primary} onClick={s.next}>Next</button>;
      break;
    case 'selfcheck':
      actions = (
        <>
          <button className={secondary} disabled={s.saving} onClick={() => s.verdict('again', images)}>Again</button>
          <button className={primary} disabled={s.saving} onClick={() => s.verdict('got-it', images)}>Got it</button>
        </>
      );
      break;
    case 'payoff':
      actions = <button className={primary} disabled={s.saving} onClick={() => s.finish(images)}>Finish</button>;
      break;
    default:
      actions = <button className={primary} onClick={onExit}>Done</button>;
  }

  return (
    <div
      data-testid="session"
      data-step={s.step}
      data-stroke-count={s.strokes.length}
      data-ghost={ghost ? 'on' : 'off'}
      className="relative h-full w-full bg-night"
    >
      <div ref={stage} className={`absolute inset-0 flex gap-2.5 p-2.5 ${orientation === 'landscape' ? 'flex-row' : 'flex-col'}`}>
        <CoachPanel lesson={s.lesson} step={s.step} orientation={orientation} dock={coachDock} />
        {orientation === 'landscape' && coachDock.hint && (
          <div
            aria-hidden="true"
            data-testid="dock-hint"
            style={{ width: coachDock.w }}
            className={`pointer-events-none absolute inset-y-2.5 z-20 rounded-[22px] bg-azure/15 ring-2 ring-azure/70 ${coachDock.hint === 'left' ? 'left-2.5' : 'right-2.5'}`}
          />
        )}
        <div ref={area} className="no-select relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-[22px] bg-page">
          <DrawingCanvas ref={canvas} strokes={s.strokes} onStrokesChange={draw} tool={activeTool} brush={brush} paint={paint} greyscale={grey && s.step === 'check'} ghostLayers={ghostLayers} onUndo={undo} onRedo={redoOne}>
            <CheckOverlay lines={overlay} visible={s.step === 'check'} strength={strength} />
          </DrawingCanvas>
          {s.step === 'done' && (
            <div data-testid="session-done" className="absolute inset-0 flex items-center justify-center">
              <p className="glass rounded-[24px] px-8 py-5 text-xl font-semibold">Saved to your library.</p>
            </div>
          )}
          <div className="absolute left-3 top-3 flex gap-2">
            <button className="pill glass pl-3" onClick={() => void close()} aria-label="Close session">
              <ChevronLeftIcon />
              <span>Close</span>
            </button>
            {drawing && (
              <div role="group" aria-label="Tool" className="glass flex gap-1 rounded-full p-1">
                <button
                  aria-label="Pencil"
                  aria-pressed={tool === 'pencil'}
                  className={`pill px-0 ${tool === 'pencil' ? 'bg-azure-deep text-white' : 'hover:bg-white/10'}`}
                  style={{ width: 44 }}
                  onClick={() => setTool('pencil')}
                >
                  <PencilIcon />
                </button>
                <button
                  aria-label="Eraser"
                  aria-pressed={tool === 'eraser'}
                  className={`pill px-0 ${tool === 'eraser' ? 'bg-azure-deep text-white' : 'hover:bg-white/10'}`}
                  style={{ width: 44 }}
                  onClick={() => setTool('eraser')}
                >
                  <EraserIcon />
                </button>
                {toneTools && (
                  <>
                    <button
                      aria-label="Tone brush"
                      aria-pressed={tool === 'tone'}
                      className={`pill px-0 ${tool === 'tone' ? 'bg-azure-deep text-white' : 'hover:bg-white/10'}`}
                      style={{ width: 44 }}
                      onClick={() => setTool('tone')}
                    >
                      <ToneIcon />
                    </button>
                    <button
                      aria-label="Fill"
                      aria-pressed={tool === 'fill'}
                      className={`pill px-0 ${tool === 'fill' ? 'bg-azure-deep text-white' : 'hover:bg-white/10'}`}
                      style={{ width: 44 }}
                      onClick={() => setTool('fill')}
                    >
                      <FillIcon />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          {tonePanel && (
            <PalettePanel tool={tool as 'tone' | 'fill'} color={color} tone={toneLevel} fillMode={fillMode} onColor={setColor} onTone={setToneLevel} onFillMode={setFillMode} />
          )}
          {s.step === 'check' && toneTools && <ToneCheck grey={grey} onGrey={setGrey} used={used} />}
          {drawing && (
            <div role="group" aria-label="Brush" className="glass absolute left-3 top-1/2 flex -translate-y-1/2 flex-col items-center gap-3 rounded-full p-2">
              {activeTool !== 'fill' && <PillSlider
                label="Brush size"
                value={sl.size}
                onChange={setSlider('size')}
                readout={`${brush.size < 10 ? brush.size.toFixed(1) : Math.round(brush.size)} px`}
                preview={<span className="rounded-full bg-white" style={{ width: Math.min(40, brush.size * (tool === 'eraser' ? 6 : 1.6)), height: Math.min(40, brush.size * (tool === 'eraser' ? 6 : 1.6)) }} />}
              />}
              <div className="flex flex-col gap-2">
                <button className="pill glass-flat h-11 w-11 px-0" aria-label="Undo" disabled={!s.strokes.length} onClick={undo}>
                  <UndoIcon />
                </button>
                <button className="pill glass-flat h-11 w-11 px-0" aria-label="Redo" disabled={!redo.length} onClick={redoOne}>
                  <RedoIcon />
                </button>
              </div>
              {activeTool !== 'fill' && <PillSlider label="Opacity" value={sl.opacity} onChange={setSlider('opacity')} readout={`${Math.round(brush.opacity * 100)}%`} />}
            </div>
          )}
          {s.step !== 'done' && <AttemptsDrawer lessonId={s.lesson.id} refreshKey={s.savedCount} onGhost={setGhost} />}
          {s.error && (
            <p role="alert" className="glass absolute inset-x-0 bottom-24 mx-auto w-fit rounded-full px-5 py-3 text-base font-semibold text-coral">
              {s.error}
            </p>
          )}
          <div className="absolute bottom-3 right-3 flex gap-2">{actions}</div>
        </div>
      </div>
      {s.reference && s.step !== 'done' && <Suspense fallback={null}><ReferenceWindow params={s.reference} initialCamera={useSession.getState().camera} onCameraChange={s.setCamera} onParamsChange={s.setReference} /></Suspense>}
    </div>
  );
}
