import { useEffect, useState } from 'react';
import { SessionScreen } from './session/SessionScreen';
import { useSession } from './session/useSession';
import { clearDraft, loadDraft } from './library/db';
import { lessonById } from './curriculum/units';
import { DrawingCanvas } from './canvas/DrawingCanvas';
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
  if (name === 'canvas') {
    return (
      <div data-testid="harness" data-strokes={JSON.stringify(strokes)} className="h-full w-full">
        <DrawingCanvas strokes={strokes} onStrokesChange={setStrokes} />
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
