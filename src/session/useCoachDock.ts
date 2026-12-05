import { useRef, useState, type PointerEvent, type KeyboardEvent } from 'react';

export type Dock = 'left' | 'right' | 'float';
export const COACH_W = 240;
export const MIN_W = 200;
export const MAX_W = 480;
export const MIN_H = 160;
const EDGE = 90; // pointer this close to a side edge docks the panel there
const KEY = 'manga.coach';

interface Saved {
  dock: Dock;
  x: number;
  y: number;
  /** Panel width in px. */
  w: number;
  /** Floating height in px; null sizes to the content. */
  h: number | null;
}

function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (v && ['left', 'right', 'float'].includes(v.dock))
      return {
        dock: v.dock,
        x: Number(v.x) || 12,
        y: Number(v.y) || 12,
        w: clamp(Number(v.w) || COACH_W, MIN_W, MAX_W),
        h: v.h == null ? null : Math.max(MIN_H, Number(v.h) || MIN_H),
      };
  } catch {
    /* storage can be unavailable */
  }
  return { dock: 'left', x: 12, y: 12, w: COACH_W, h: null };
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
      const x = clamp(e.clientX - d.dx - box.left, 0, box.width - latest.current.w);
      const y = clamp(e.clientY - d.dy - box.top, 0, box.height - 96);
      setState((s) => ({ ...s, dock: 'float', x, y }));
      latest.current = { ...latest.current, dock: 'float', x, y };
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

  const resize = useRef<{ id: number; sx: number; sy: number; w: number; h: number } | null>(null);
  /** Corner handle: grows the panel from its bottom-right corner (bottom-left when docked on the right). */
  const resizeProps = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      const panel = e.currentTarget.closest('[data-testid=coach-panel]') as HTMLElement;
      const r = panel.getBoundingClientRect();
      resize.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, w: r.width, h: r.height };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic pointers can't be captured */
      }
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const r = resize.current;
      const box = container.current?.getBoundingClientRect();
      if (!r || r.id !== e.pointerId || !box) return;
      const cur = latest.current;
      const dir = cur.dock === 'right' ? -1 : 1;
      const room = cur.dock === 'float' ? box.width - cur.x : box.width * 0.6;
      const w = clamp(r.w + dir * (e.clientX - r.sx), MIN_W, Math.min(MAX_W, room));
      const h = cur.dock === 'float' ? clamp(r.h + (e.clientY - r.sy), MIN_H, box.height - cur.y) : cur.h;
      latest.current = { ...cur, w, h };
      setState(latest.current);
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      if (resize.current?.id !== e.pointerId) return;
      resize.current = null;
      save(latest.current);
    },
    onPointerCancel() {
      resize.current = null;
    },
    onKeyDown(e: KeyboardEvent<HTMLElement>) {
      const cur = latest.current;
      const dir = cur.dock === 'right' ? -1 : 1;
      let { w, h } = cur;
      if (e.key === 'ArrowRight') w = clamp(w + dir * 20, MIN_W, MAX_W);
      else if (e.key === 'ArrowLeft') w = clamp(w - dir * 20, MIN_W, MAX_W);
      else if (e.key === 'ArrowDown' && cur.dock === 'float') h = Math.max(MIN_H, (h ?? 300) + 20);
      else if (e.key === 'ArrowUp' && cur.dock === 'float') h = Math.max(MIN_H, (h ?? 300) - 20);
      else return;
      commit({ ...cur, w, h });
      e.preventDefault();
    },
  };

  return { ...state, hint, gripProps, resizeProps };
}
