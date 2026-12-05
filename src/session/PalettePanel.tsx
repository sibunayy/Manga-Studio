import { SWATCHES, TONE_LEVELS } from '../canvas/palette';

export type FillMode = 'flat' | 'tone';

interface Props {
  tool: 'tone' | 'fill';
  color: string;
  tone: number;
  fillMode: FillMode;
  onColor: (c: string) => void;
  onTone: (t: number) => void;
  onFillMode: (m: FillMode) => void;
}

const ring = 'ring-2 ring-azure ring-offset-2 ring-offset-[#18191D]';

/** Screentone dots as a chip background: black dots on paper, sized to the density. */
function dots(level: number): React.CSSProperties {
  const r = Math.sqrt(level / Math.PI) * 5.5;
  return { backgroundColor: '#F8F6F1', backgroundImage: `radial-gradient(circle at 50% 50%, #000 ${r}px, transparent ${r + 0.6}px)`, backgroundSize: '6px 6px' };
}

/** Colour swatches, screentone densities, and for a fill the choice of flat colour or tone. */
export function PalettePanel({ tool, color, tone, fillMode, onColor, onTone, onFillMode }: Props) {
  const showTone = tool === 'tone' || fillMode === 'tone';
  return (
    <div role="group" aria-label="Palette" className="glass absolute left-[84px] top-[68px] z-10 flex max-w-[calc(100%-96px)] flex-col gap-3 rounded-[24px] p-3">
      {tool === 'fill' && (
        <div role="group" aria-label="Fill with" className="flex gap-1 self-start rounded-full bg-white/10 p-1">
          {(['flat', 'tone'] as const).map((m) => (
            <button
              key={m}
              aria-pressed={fillMode === m}
              className={`pill px-4 text-[15px] ${fillMode === m ? 'bg-azure-deep text-white' : 'hover:bg-white/10'}`}
              onClick={() => onFillMode(m)}
            >
              {m === 'flat' ? 'Flat colour' : 'Screentone'}
            </button>
          ))}
        </div>
      )}
      <div role="group" aria-label={showTone ? 'Tone colour' : 'Colour'} className="flex flex-wrap gap-2">
        {SWATCHES.map((s) => (
          <button
            key={s.color}
            aria-label={s.name}
            aria-pressed={color === s.color}
            className={`h-11 w-11 shrink-0 rounded-full ${color === s.color ? ring : 'ring-1 ring-white/25'}`}
            style={{ backgroundColor: s.color }}
            onClick={() => onColor(s.color)}
          />
        ))}
      </div>
      {showTone && (
        <div role="group" aria-label="Tone density" className="flex flex-wrap gap-2">
          {TONE_LEVELS.map((t) => (
            <button
              key={t}
              aria-label={`Tone ${Math.round(t * 100)}%`}
              aria-pressed={tone === t}
              className={`flex h-11 w-14 shrink-0 items-end justify-center rounded-xl pb-0.5 text-[12px] font-semibold text-black ${tone === t ? ring : 'ring-1 ring-white/25'}`}
              style={dots(t)}
              onClick={() => onTone(t)}
            >
              <span className="rounded bg-[#F8F6F1]/90 px-1">{Math.round(t * 100)}%</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
