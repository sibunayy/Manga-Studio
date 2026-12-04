import { useState } from 'react';
import { DrawingCanvas } from './canvas/DrawingCanvas';
import type { Stroke } from './canvas/strokes';

/** Isolated component pages for end-to-end tests: /?harness=<name>. */
export function Harness({ name }: { name: string }) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  if (name === 'canvas') {
    return (
      <div data-testid="harness" data-strokes={JSON.stringify(strokes)} className="h-full w-full">
        <DrawingCanvas strokes={strokes} onStrokesChange={setStrokes} />
      </div>
    );
  }
  return null;
}
