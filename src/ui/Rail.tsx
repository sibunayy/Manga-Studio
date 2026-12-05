import type React from 'react';
import type { Route } from '../App';
import { MapIcon, SheetsIcon, SunriseIcon } from './icons';

const ITEMS: { route: Route; label: string; Icon: () => React.ReactElement }[] = [
  { route: 'today', label: 'Today', Icon: SunriseIcon },
  { route: 'map', label: 'Path', Icon: MapIcon },
  { route: 'library', label: 'Library', Icon: SheetsIcon },
];

/** Persistent studio navigation: a side rail in landscape, a bottom tab bar in portrait. Hidden while drawing. */
export function Rail({ route, go }: { route: Route; go: (r: Route) => void }) {
  return (
    <nav
      aria-label="Studio"
      className="flex w-[84px] shrink-0 flex-col items-center gap-2 px-2 pb-6 pt-5 portrait:w-full portrait:flex-row portrait:justify-around portrait:gap-1 portrait:border-t portrait:border-hair portrait:bg-night portrait:px-3 portrait:py-1.5"
    >
      {ITEMS.map(({ route: r, label, Icon }) => (
        <button
          key={r}
          aria-current={route === r ? 'page' : undefined}
          onClick={() => go(r)}
          className={`relative flex min-h-[56px] w-full flex-col items-center justify-center gap-1 rounded-chip text-[13px] font-semibold portrait:flex-1 ${route === r ? 'bg-white/12 text-snow' : 'text-mist active:bg-white/8'}`}
        >
          <Icon />
          {label}
          {route === r && <span aria-hidden="true" className="ink-rule absolute bottom-1 w-6 text-snow portrait:hidden" style={{ height: 3 }} />}
        </button>
      ))}
    </nav>
  );
}
