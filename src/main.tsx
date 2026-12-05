import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './theme.css';
import App from './App';
// Test-only harness: kept out of the main chunk.
const Harness = lazy(() => import('./harness').then((m) => ({ default: m.Harness })));

const harness = new URLSearchParams(location.search).get('harness');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {harness ? <Suspense fallback={null}><Harness name={harness} /></Suspense> : <App />}
  </StrictMode>,
);
