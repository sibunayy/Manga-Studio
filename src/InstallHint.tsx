import { useState } from 'react';

const KEY = 'manga-studio-install-hint-dismissed';

function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

function dismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function InstallHint() {
  const [show, setShow] = useState(() => !isStandalone() && !dismissed());
  if (!show) return null;
  const dismiss = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* storage can be unavailable; the hint just shows again next time */
    }
    setShow(false);
  };
  return (
    <div role="note" className="mx-4 mb-4 flex shrink-0 items-center justify-between gap-4 border-[3px] border-sumi bg-panel py-2 pl-4 pr-2 text-base">
      <span>Add to Home Screen to keep your drawings safe.</span>
      <button className="btn btn-line btn-small" onClick={dismiss}>Dismiss</button>
    </div>
  );
}
