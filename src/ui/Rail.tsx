import type React from 'react';
import type { Route } from '../App';
import { GridIcon, HomeIcon, MapIcon } from './icons';

const ITEMS: { route: Route; label: string; Icon: () => React.ReactElement }[] = [
  { route: 'today', label: 'Today', Icon: HomeIcon },
  { route: 'map', label: 'Path', Icon: MapIcon },
  { route: 'library', label: 'Library', Icon: GridIcon },
];

/** Persistent studio navigation. Hidden while drawing. */
export function Rail({ route, go }: { route: Route; go: (r: Route) => void }) {
  return (
    <nav aria-label="Studio" className="flex w-[84px] shrink-0 flex-col items-center gap-2 px-2 pb-6 pt-5">
      {ITEMS.map(({ route: r, label, Icon }) => (
        <button
          key={r}
          aria-current={route === r ? 'page' : undefined}
          onClick={() => go(r)}
          className={`flex min-h-[64px] w-full flex-col items-center justify-center gap-1 rounded-2xl text-[12px] font-semibold ${route === r ? 'bg-white/12 text-snow' : 'text-mist active:bg-white/8'}`}
        >
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  );
}
