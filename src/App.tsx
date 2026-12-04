import { createContext, useContext, useState } from 'react';

export type Route = 'today' | 'session' | 'map' | 'library';

const RouteContext = createContext<[Route, (r: Route) => void]>(['today', () => {}]);

export function useRoute(): [Route, (r: Route) => void] {
  return useContext(RouteContext);
}

export default function App() {
  const state = useState<Route>('today');
  const [route] = state;
  return (
    <RouteContext.Provider value={state}>
      <main className="h-full" data-route={route}>
        {route}
      </main>
    </RouteContext.Provider>
  );
}
