import { useState } from 'react';
import { DrawingCanvas } from './canvas/DrawingCanvas';
import type { Stroke } from './canvas/strokes';
import { ReferenceWindow } from './reference/ReferenceWindow';
import { generateReference } from './reference/params';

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
  if (name === 'reference') {
    return (
      <div className="relative h-full w-full">
        <ReferenceWindow params={generateReference('mixed', 1)} />
      </div>
    );
  }
  return null;
}
