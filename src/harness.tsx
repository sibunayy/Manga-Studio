import { useEffect, useRef, useState } from 'react';
import { SessionScreen } from './session/SessionScreen';
import { useSession } from './session/useSession';
import { clearDraft, loadDraft } from './library/db';
import { lessonById } from './curriculum/units';
import { DrawingCanvas, type DrawingCanvasHandle } from './canvas/DrawingCanvas';
import type { Stroke } from './canvas/strokes';
import { ReferenceWindow } from './reference/ReferenceWindow';
import { generateReference } from './reference/params';

/** Isolated component pages for end-to-end tests: /?harness=<name>. */
function SessionHarness() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    void (async () => {
      if (q.get('fresh')) await clearDraft();
      const draft = await loadDraft();
      if (!draft || !useSession.getState().resume(draft)) useSession.getState().start(lessonById(q.get('lesson') ?? 'u1-l1')!);
      setReady(true);
    })();
  }, []);
  return ready ? <SessionScreen onExit={() => {}} /> : null;
}

export function Harness({ name }: { name: string }) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  if (name === 'session') return <SessionHarness />;
  const canvas = useRef<DrawingCanvasHandle>(null);
  useEffect(() => {
    (window as unknown as { __toPng: () => Promise<Blob> }).__toPng = () => canvas.current!.toPng();
  }, []);
  if (name === 'canvas') {
    const ghost = new URLSearchParams(location.search).get('ghost')
      ? [[{ tool: 'pencil' as const, points: [{ x: 0.1, y: 0.1, p: 1, t: 0 }, { x: 0.5, y: 0.5, p: 1, t: 1 }] }]]
      : undefined;
    return (
      <div data-testid="harness" data-strokes={JSON.stringify(strokes)} className="h-full w-full">
        <DrawingCanvas ref={canvas} strokes={strokes} onStrokesChange={setStrokes} ghostLayers={ghost} />
      </div>
    );
  }
  if (name === 'reference') {
    return (
      <div className="relative h-full w-full">
        <ReferenceWindow params={generateReference('mixed', 1)} />
      </div>
    );
  }
  return null;
}
