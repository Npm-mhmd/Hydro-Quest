import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { toDayKey } from '../domain/game';

/**
 * Returns the current local calendar day key and refreshes it when the date
 * rolls over or the app returns to the foreground.
 */
export function useDayKey() {
  const [dayKey, setDayKey] = useState(() => toDayKey(new Date()));

  useEffect(() => {
    const refresh = () => {
      const next = toDayKey(new Date());
      setDayKey((previous) => (previous === next ? previous : next));
    };
    const intervalId = setInterval(refresh, 20000);
    let subscription = null;
    try {
      subscription = AppState.addEventListener('change', (nextState) => {
        if (nextState === 'active') refresh();
      });
    } catch (error) {
      subscription = null;
    }
    return () => {
      clearInterval(intervalId);
      if (subscription && typeof subscription.remove === 'function') subscription.remove();
    };
  }, []);

  return dayKey;
}
