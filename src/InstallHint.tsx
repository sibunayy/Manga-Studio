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
    <div
      role="note"
      className="glass fixed inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-[480px] items-center justify-between gap-3 rounded-surface py-2 pl-4 pr-2 text-[15px] leading-snug landscape:bottom-4 landscape:w-fit"
    >
      <span>Add to Home Screen so Safari does not clear your drawings.</span>
      <button className="pill glass-flat" onClick={dismiss}>Dismiss</button>
    </div>
  );
}
