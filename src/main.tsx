import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme.css';
import App from './App';
import { Harness } from './harness';

const harness = new URLSearchParams(location.search).get('harness');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {harness ? <Harness name={harness} /> : <App />}
  </StrictMode>,
);
