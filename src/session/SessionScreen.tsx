import { useEffect, useMemo, useRef, useState } from 'react';
import { DrawingCanvas, type DrawingCanvasHandle } from '../canvas/DrawingCanvas';
import { ReferenceWindow } from '../reference/ReferenceWindow';
import { constructionLines } from '../reference/construction';
import { fitOverlay } from '../check/fitOverlay';
import { CheckOverlay } from '../check/CheckOverlay';
import { CoachPanel } from './CoachPanel';
import { AttemptsDrawer } from './AttemptsDrawer';
import type { Stroke } from '../canvas/strokes';
import { useSession } from './useSession';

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

const primary = 'h-12 min-w-[44px] rounded-xl bg-ink px-6 text-base text-paper';
const secondary = 'h-12 min-w-[44px] rounded-xl border border-chrome-1 bg-white px-5 text-base text-ink';

export function SessionScreen({ onExit }: { onExit: () => void }) {
  const s = useSession();
  const orientation = useOrientation();
  const canvas = useRef<DrawingCanvasHandle>(null);
  const area = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<'pencil' | 'eraser'>('pencil');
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

  const overlay = useMemo(() => {
    if (s.step !== 'check' || !s.reference || !s.lesson) return [];
    const r = area.current?.getBoundingClientRect();
    const unit = r ? Math.min(r.width, r.height) : 1;
    const page = r ? { w: r.width / unit, h: r.height / unit } : { w: 1, h: 1 };
    const lines = constructionLines(s.reference, { light: s.lesson.lightRequired, camera: s.camera ?? undefined });
    return fitOverlay(lines, s.strokes, page);
  }, [s.step, s.reference, s.lesson, s.camera, s.strokes]);

  if (!s.lesson) return null;
  const images = async () => ({ png: await canvas.current!.toPng(), thumb: await canvas.current!.toPng(320) });
  const drawing = s.step === 'warmup' || s.step === 'drill' || s.step === 'payoff';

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
      className={`relative flex h-full w-full ${orientation === 'landscape' ? 'flex-row' : 'flex-col'}`}
    >
      <CoachPanel lesson={s.lesson} step={s.step} orientation={orientation} />
      <div ref={area} className="relative min-h-0 min-w-0 flex-1">
        <DrawingCanvas ref={canvas} strokes={s.strokes} onStrokesChange={s.setStrokes} tool={tool} ghostLayers={ghostLayers} />
        <CheckOverlay lines={overlay} visible={s.step === 'check'} />
        {s.step === 'done' && (
          <div data-testid="session-done" className="absolute inset-0 flex items-center justify-center text-xl">
            Saved to your library.
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          <button className={secondary} onClick={onExit} aria-label="Close session">Close</button>
          {drawing && (
            <button className={secondary} aria-pressed={tool === 'eraser'} onClick={() => setTool((t) => (t === 'pencil' ? 'eraser' : 'pencil'))}>
              {tool === 'pencil' ? 'Eraser' : 'Pencil'}
            </button>
          )}
        </div>
        {s.step !== 'done' && <AttemptsDrawer lessonId={s.lesson.id} refreshKey={s.savedCount} onGhost={setGhost} />}
        {s.error && (
          <p role="alert" className="absolute inset-x-0 bottom-20 mx-auto w-fit rounded-xl bg-white px-4 py-3 text-base text-ink">
            {s.error}
          </p>
        )}
        <div className="absolute bottom-3 right-3 flex gap-2">{actions}</div>
      </div>
      {s.reference && s.step !== 'done' && <ReferenceWindow params={s.reference} onCameraChange={s.setCamera} />}
    </div>
  );
}
