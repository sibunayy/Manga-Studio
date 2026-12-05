import { createContext, lazy, Suspense, useContext, useEffect, useState } from 'react';
import { TodayScreen } from './today/TodayScreen';
import { LessonMap } from './map/LessonMap';
import { LibraryScreen } from './library/LibraryScreen';
import { useSession } from './session/useSession';
import { loadDraft, type Draft } from './library/db';
import { Rail } from './ui/Rail';
import type { Lesson } from './curriculum/types';
import { InstallHint } from './InstallHint';

// The session screen pulls in the canvas and three.js, so it loads as its own chunk.
// Today, Map and Library paint without it; we fetch it once the shell is idle so Start is instant.
const loadSessionScreen = () => import('./session/SessionScreen');
const SessionScreen = lazy(() => loadSessionScreen().then((m) => ({ default: m.SessionScreen })));

export type Route = 'today' | 'session' | 'map' | 'library';

const RouteContext = createContext<[Route, (r: Route) => void]>(['today', () => {}]);

export function useRoute(): [Route, (r: Route) => void] {
  return useContext(RouteContext);
}

export default function App() {
  const state = useState<Route>('today');
  const [route, go] = state;
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    const id = setTimeout(() => void loadSessionScreen().catch(() => {}), 1500);
    return () => clearTimeout(id);
  }, []);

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
        <main key={route} className={`min-h-0 min-w-0 flex-1 ${route === 'session' ? '' : 'fade-in'}`} data-route={route}>
          {route === 'today' && <TodayScreen onStart={start} draft={draft} onResume={resume} onOpenPath={() => go('map')} />}
          {route === 'map' && <LessonMap onStart={start} />}
          {route === 'session' && (
            <Suspense fallback={<div className="h-full" aria-busy="true" />}>
              <SessionScreen onExit={() => go('today')} />
            </Suspense>
          )}
          {route === 'library' && <LibraryScreen onGoToday={() => go('today')} />}
        </main>
      </div>
      {route === 'today' && <InstallHint />}
    </RouteContext.Provider>
  );
}
