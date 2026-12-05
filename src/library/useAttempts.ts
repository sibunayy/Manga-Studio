import { useCallback, useEffect, useState } from 'react';
import { listAttempts, type Attempt } from './db';
import { useSession } from '../session/useSession';

export type AttemptsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; attempts: Attempt[] };

/**
 * The saved attempts, with loading and error kept apart from "none yet".
 * Reloads when a session finishes saving, because a save can land after the session screen has closed.
 */
export function useAttempts(): AttemptsState & { retry: () => void; reload: () => void } {
  const [state, setState] = useState<AttemptsState>({ status: 'loading' });
  const [tries, setTries] = useState(0);
  const saved = useSession((s) => s.savedCount);
  useEffect(() => {
    let live = true;
    listAttempts().then(
      (attempts) => live && setState({ status: 'ready', attempts }),
      () => live && setState({ status: 'error' }),
    );
    return () => { live = false; };
  }, [tries, saved]);
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setTries((n) => n + 1);
  }, []);
  /** Fetch again without going back to the loading state, for when the screen is already showing the list. */
  const reload = useCallback(() => setTries((n) => n + 1), []);
  return { ...state, retry, reload };
}
