import { useEffect, useRef, useState } from 'react';
import { SessionScreen } from './session/SessionScreen';
import { useSession } from './session/useSession';
import { clearDraft, loadDraft } from './library/db';
import { lessonById } from './curriculum/units';
import { DrawingCanvas, type DrawingCanvasHandle } from './canvas/DrawingCanvas';
import type { Stroke, Tool } from './canvas/strokes';
import { ReferenceWindow } from './reference/ReferenceWindow';
import { generateReference } from './reference/params';
import { FigureSvg, type Stage } from './figures/lessons';
import { allLessons } from './curriculum/units';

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
  const [tool, setTool] = useState<Tool>('pencil');
  const [paint, setPaint] = useState<{ color: string; tone?: number }>({ color: '#000000' });
  if (name === 'session') return <SessionHarness />;
  if (name === 'figures') {
    const only = new URLSearchParams(location.search).get('lesson');
    const stages: Stage[] = [1, 2, 3, 4, 'example'];
    return (
      <div className="h-full w-full overflow-auto bg-night p-4 text-snow">
        {allLessons().filter((l) => !only || l.id === only).map((l) => (
          <section key={l.id} className="mb-6">
            <h2 className="mb-2 text-sm font-semibold">{l.id} {l.title}</h2>
            <div className="grid grid-cols-5 gap-2">
              {stages.map((st) => (
                <div key={String(st)} className="overflow-hidden rounded-chip bg-white">
                  <FigureSvg lessonId={l.id} stage={st} title={`${l.title} ${st}`} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }
  const canvas = useRef<DrawingCanvasHandle>(null);
  useEffect(() => {
    const w = window as unknown as { __toPng: () => Promise<Blob>; __setTool: (t: Tool) => void; __setPaint: (p: { color: string; tone?: number }) => void; __undo: () => void };
    w.__toPng = () => canvas.current!.toPng();
    w.__setTool = setTool;
    w.__setPaint = setPaint;
    w.__undo = () => setStrokes((all) => all.slice(0, -1));
  }, []);
  if (name === 'canvas') {
    const ghost = new URLSearchParams(location.search).get('ghost')
      ? [[{ tool: 'pencil' as const, points: [{ x: 0.1, y: 0.1, p: 1, t: 0 }, { x: 0.5, y: 0.5, p: 1, t: 1 }] }]]
      : undefined;
    return (
      <div data-testid="harness" data-strokes={JSON.stringify(strokes)} className="h-full w-full">
        <DrawingCanvas ref={canvas} strokes={strokes} onStrokesChange={setStrokes} ghostLayers={ghost} tool={tool} paint={paint} brush={tool === 'tone' ? { size: 40, opacity: 1 } : undefined} />
      </div>
    );
  }
  if (name === 'reference') {
    const query = new URLSearchParams(location.search);
    return (
      <div className="relative h-full w-full">
        <ReferenceWindow params={generateReference(query.get('kind') === 'figure' ? 'figure' : 'mixed', Number(query.get('seed') ?? 1))} />
      </div>
    );
  }
  return null;
}
