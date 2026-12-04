import { createContext, useContext, useEffect, useState } from 'react';
import { TodayScreen } from './today/TodayScreen';
import { LessonMap } from './map/LessonMap';
import { LibraryScreen } from './library/LibraryScreen';
import { SessionScreen } from './session/SessionScreen';
import { useSession } from './session/useSession';
import { loadDraft } from './library/db';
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
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadDraft()
      .then((d) => {
        if (d && useSession.getState().resume(d)) go('session');
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, [go]);

  const start = (lesson: Lesson) => {
    useSession.getState().start(lesson);
    go('session');
  };

  return (
    <RouteContext.Provider value={state}>
      <div className="flex h-full flex-col">
      <main className="min-h-0 flex-1" data-route={route}>
        {ready && route === 'today' && <TodayScreen onStart={start} go={go} />}
        {route === 'map' && <LessonMap onStart={start} onBack={() => go('today')} />}
        {route === 'session' && <SessionScreen onExit={() => go('today')} />}
        {route === 'library' && <LibraryScreen onBack={() => go('today')} />}
      </main>
      {route !== 'session' && <InstallHint />}
      </div>
    </RouteContext.Provider>
  );
}
