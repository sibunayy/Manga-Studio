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
    <div role="note" className="glass fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit max-w-[90vw] items-center gap-4 rounded-full py-2 pl-5 pr-2 text-base">
      <span>Add to Home Screen to keep your drawings safe.</span>
      <button className="pill glass-flat" onClick={dismiss}>Dismiss</button>
    </div>
  );
}
