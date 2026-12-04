import { useRef, useState, type PointerEvent, type KeyboardEvent } from 'react';

export type Dock = 'left' | 'right' | 'float';
export const COACH_W = 240;
const EDGE = 90; // pointer this close to a side edge docks the panel there
const KEY = 'manga.coach';

interface Saved {
  dock: Dock;
  x: number;
  y: number;
}

function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (v && ['left', 'right', 'float'].includes(v.dock)) return { dock: v.dock, x: Number(v.x) || 12, y: Number(v.y) || 12 };
  } catch {
    /* storage can be unavailable */
  }
  return { dock: 'left', x: 12, y: 12 };
}

function save(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* light convenience only */
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Where the coach panel lives: docked to the left or right side, or floating anywhere.
 * Drag the grip to float it; let go near a side edge to dock it there.
 */
export function useCoachDock(container: React.RefObject<HTMLElement | null>) {
  const [state, setState] = useState<Saved>(load);
  const [hint, setHint] = useState<'left' | 'right' | null>(null);
  const hintRef = useRef<'left' | 'right' | null>(null);
  const drag = useRef<{ id: number; sx: number; sy: number; dx: number; dy: number; moved: boolean } | null>(null);
  const latest = useRef(state);
  latest.current = state;

  const commit = (next: Saved) => {
    latest.current = next;
    setState(next);
    save(next);
  };
  const setHintBoth = (h: 'left' | 'right' | null) => {
    hintRef.current = h;
    setHint(h);
  };

  const gripProps = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      const panel = e.currentTarget.closest('[data-testid=coach-panel]') as HTMLElement;
      const r = panel.getBoundingClientRect();
      drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic pointers can't be captured */
      }
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      const box = container.current?.getBoundingClientRect();
      if (!d || d.id !== e.pointerId || !box) return;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
      d.moved = true;
      const x = clamp(e.clientX - d.dx - box.left, 0, box.width - COACH_W);
      const y = clamp(e.clientY - d.dy - box.top, 0, box.height - 96);
      setState((s) => ({ ...s, dock: 'float', x, y }));
      latest.current = { dock: 'float', x, y };
      const px = e.clientX - box.left;
      setHintBoth(px < EDGE ? 'left' : px > box.width - EDGE ? 'right' : null);
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      drag.current = null;
      if (d.moved) commit(hintRef.current ? { ...latest.current, dock: hintRef.current } : latest.current);
      setHintBoth(null);
    },
    onPointerCancel() {
      drag.current = null;
      setHintBoth(null);
    },
    onKeyDown(e: KeyboardEvent<HTMLElement>) {
      if (e.key === 'ArrowLeft') commit({ ...latest.current, dock: 'left' });
      else if (e.key === 'ArrowRight') commit({ ...latest.current, dock: 'right' });
      else return;
      e.preventDefault();
    },
  };

  return { ...state, hint, gripProps };
}
