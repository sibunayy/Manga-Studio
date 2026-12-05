import { greyOf, type UsedPaint } from '../canvas/palette';

interface Props {
  grey: boolean;
  onGrey: (g: boolean) => void;
  used: UsedPaint;
}

/** On the check step: see the drawing in colour or greyscale, with each colour beside the grey it becomes. */
export function ToneCheck({ grey, onGrey, used }: Props) {
  return (
    <div role="group" aria-label="Value check" className="glass absolute right-3 top-3 z-10 flex max-w-[min(360px,calc(100%-24px))] flex-col gap-3 rounded-[24px] p-3">
      <div role="group" aria-label="View" className="flex gap-1 self-end rounded-full bg-white/10 p-1">
        {([false, true] as const).map((g) => (
          <button key={String(g)} aria-pressed={grey === g} className={`pill px-4 text-[15px] ${grey === g ? 'bg-azure-deep text-white' : 'hover:bg-white/10'}`} onClick={() => onGrey(g)}>
            {g ? 'Greyscale' : 'Colour'}
          </button>
        ))}
      </div>
      {(used.colors.length > 0 || used.tones.length > 0) && (
        <ul aria-label="Palette used" className="flex flex-wrap gap-x-3 gap-y-2 text-[14px] text-mist">
          {used.colors.map((c) => (
            <li key={c} className="flex items-center gap-1.5" aria-label={`${c} becomes ${greyOf(c)}`}>
              <span className="h-7 w-7 rounded-full ring-1 ring-white/25" style={{ backgroundColor: c }} />
              <span aria-hidden="true">→</span>
              <span className="h-7 w-7 rounded-full ring-1 ring-white/25" style={{ backgroundColor: greyOf(c) }} />
            </li>
          ))}
          {used.tones.map((t) => (
            <li key={t} className="rounded-full bg-white/10 px-2.5 py-1">Tone {Math.round(t * 100)}%</li>
          ))}
        </ul>
      )}
    </div>
  );
}
