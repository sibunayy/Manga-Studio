import { useEffect, useRef, useState } from 'react';
import type { Polyline } from './fitOverlay';

/** Dashed construction lines over the canvas. Points are in page units (multiples of the shorter side). */
export function CheckOverlay({ lines, visible }: { lines: Polyline[]; visible: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const [unit, setUnit] = useState(1);
  useEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setUnit(Math.min(r.width, r.height) || 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <svg
      ref={ref}
      data-testid="check-overlay"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {lines.map((l, i) => (
        <polyline
          key={i}
          points={l.map(([x, y]) => `${x * unit},${y * unit}`).join(' ')}
          fill="none"
          stroke="#888780"
          strokeWidth={1.5}
          strokeDasharray="6 5"
        />
      ))}
    </svg>
  );
}
