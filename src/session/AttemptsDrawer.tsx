import { useEffect, useState } from 'react';
import { listAttempts, type Attempt } from '../library/db';
import { deserialise, type Stroke } from '../canvas/strokes';

function Thumb({ a, selected, onTap }: { a: Attempt; selected: boolean; onTap: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(a.thumb);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [a.thumb]);
  return (
    <button
      data-testid="attempt-thumb"
      data-finished={a.finishedAt}
      aria-pressed={selected}
      aria-label={`Show try from ${new Date(a.finishedAt).toLocaleTimeString()} as a ghost`}
      onClick={onTap}
      className={`h-20 w-20 shrink-0 overflow-hidden border-[3px] bg-panel ${selected ? 'border-blue-deep' : 'border-sumi'}`}
    >
      {url && <img src={url} alt="" loading="lazy" className="h-full w-full object-contain" />}
    </button>
  );
}

export function AttemptsDrawer({ lessonId, refreshKey, onGhost }: { lessonId: string; refreshKey: number; onGhost: (s: Stroke[] | null) => void }) {
  const [items, setItems] = useState<Attempt[]>([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    listAttempts({ lessonId }).then((all) => live && setItems(all.filter((a) => a.kind === 'drill')));
    return () => {
      live = false;
    };
  }, [lessonId, refreshKey]);

  if (!items.length) return null;

  const toggle = (a: Attempt) => {
    const next = selected === a.id ? null : a.id;
    setSelected(next);
    onGhost(next ? deserialise(a.strokesJson) : null);
  };

  return (
    <div className="absolute bottom-24 left-12 z-10 flex max-w-[calc(100%-24px)] flex-col items-start gap-2">
      {open && (
        <div className="flex max-w-full gap-2 overflow-x-auto border-[3px] border-sumi bg-sheet p-2">
          {items.map((a) => (
            <Thumb key={a.id} a={a} selected={selected === a.id} onTap={() => toggle(a)} />
          ))}
        </div>
      )}
      <button
        className="btn btn-line btn-small"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        Past tries ({items.length})
      </button>
    </div>
  );
}
