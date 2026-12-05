import { createContext, useContext, useEffect, useState } from 'react';
import { TodayScreen } from './today/TodayScreen';
import { LessonMap } from './map/LessonMap';
import { LibraryScreen } from './library/LibraryScreen';
import { SessionScreen } from './session/SessionScreen';
import { useSession } from './session/useSession';
import { loadDraft, type Draft } from './library/db';
import { Rail } from './ui/Rail';
import type { Lesson } from './curriculum/types';
import { InstallHint } from './InstallHint';

export type Route = 'today' | 'session' | 'map' | 'library';

const RouteContext = createContext<[Route, (r: Route) => void]>(['today', () => {}]);

export function useRoute(): [Route, (r: Route) => void] {
  return useContext(RouteContext);
}

export default function App() {
  const state = useState<Route>('today');
  const [route, go] = state;
  const [draft, setDraft] = useState<Draft | null>(null);

  // Look for an unfinished drawing whenever we are outside a session. Today offers it as a Resume card.
  useEffect(() => {
    if (route === 'session') return;
    loadDraft().then((d) => setDraft(d ?? null), () => setDraft(null));
  }, [route]);

  const resume = () => {
    if (draft && useSession.getState().resume(draft)) go('session');
  };

  const start = (lesson: Lesson) => {
    useSession.getState().start(lesson);
    go('session');
  };

  return (
    <RouteContext.Provider value={state}>
      <div className="flex h-full portrait:flex-col-reverse">
        {route !== 'session' && <Rail route={route} go={go} />}
        <main className="min-h-0 min-w-0 flex-1" data-route={route}>
          {route === 'today' && <TodayScreen onStart={start} draft={draft} onResume={resume} onOpenPath={() => go('map')} />}
          {route === 'map' && <LessonMap onStart={start} />}
          {route === 'session' && <SessionScreen onExit={() => go('today')} />}
          {route === 'library' && <LibraryScreen onGoToday={() => go('today')} />}
        </main>
      </div>
      {route === 'today' && <InstallHint />}
    </RouteContext.Provider>
  );
}
