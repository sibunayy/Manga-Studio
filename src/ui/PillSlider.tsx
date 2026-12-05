import { useRef, useState, type ReactNode } from 'react';

const PAD = 22; // half the thumb height: keeps the thumb fully inside the track at both ends

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

interface Props {
  label: string;
  /** 0 (bottom) to 1 (top). */
  value: number;
  onChange: (v: number) => void;
  /** Text shown in the bubble while dragging. */
  readout: string;
  /** Optional preview shown beside the readout, such as a dot at the brush size. */
  preview?: ReactNode;
}

/** A tall vertical slider in a pill-shaped track, with a bubble that shows the value while you drag. */
export function PillSlider({ label, value, onChange, readout, preview }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState(false);

  const setFrom = (clientY: number) => {
    const r = track.current!.getBoundingClientRect();
    onChange(clamp01(1 - (clientY - r.top - PAD) / (r.height - 2 * PAD)));
  };
  const down = (e: React.PointerEvent) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer may already be gone */
    }
    setDrag(true);
    setFrom(e.clientY);
  };
  const move = (e: React.PointerEvent) => {
    if (drag) setFrom(e.clientY);
  };
  const up = () => setDrag(false);
  const key = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.2 : 0.05;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') onChange(clamp01(value + step));
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') onChange(clamp01(value - step));
    else return;
    e.preventDefault();
  };

  const thumbBottom = `calc(${PAD}px + (100% - ${2 * PAD}px) * ${value} - 8px)`;
  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={readout}
      data-testid={`slider-${label.toLowerCase().replace(/\s+/g, '-')}`}
      className="relative h-[clamp(88px,15vh,170px)] landscape:h-[clamp(110px,20vh,170px)] w-11 shrink-0 rounded-full bg-white/10"
      style={{ touchAction: 'none' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      <div className="absolute inset-x-0 bottom-0 rounded-full bg-white/25" style={{ height: `calc(${PAD}px + (100% - ${2 * PAD}px) * ${value})` }} />
      <div className="absolute left-1/2 h-4 w-8 -translate-x-1/2 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.4)]" style={{ bottom: thumbBottom }} />
      {drag && (
        <div
          aria-hidden="true"
          className="glass pointer-events-none absolute left-full z-10 ml-3 flex items-center gap-3 whitespace-nowrap rounded-full py-2 pl-3 pr-4 text-[15px] font-semibold tabular-nums"
          style={{ bottom: `calc(${PAD}px + (100% - ${2 * PAD}px) * ${value} - 8px)`, transform: 'translateY(50%)' }}
        >
          {preview}
          <span>{readout}</span>
        </div>
      )}
    </div>
  );
}
