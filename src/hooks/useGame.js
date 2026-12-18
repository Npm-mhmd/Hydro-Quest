import { useCallback, useEffect, useRef, useState } from 'react';
import { applyAction, createInitialState, normalizeState } from '../domain/game';
import { clearStoredState, loadStoredState, saveStoredState } from '../services/storage';

/**
 * Owns the persisted game state. Every state-changing action is written through
 * to SQLite (native) or localStorage (web) through a serialized save queue.
 */
export function useGame() {
  const [state, setState] = useState(null);
  const [ready, setReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState(null);
  const stateRef = useRef(null);
  const mountedRef = useRef(true);
  const saveChainRef = useRef(Promise.resolve());

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    (async () => {
      let result = { state: null, error: null };
      try {
        result = await loadStoredState();
      } catch (error) {
        result = { state: null, error: error?.message || 'Could not load saved progress.' };
      }
      if (cancelled) return;

      let initial = null;
      if (result.error) setStorageWarning(result.error);
      if (result.state) {
        const normalized = normalizeState(result.state, new Date());
        if (normalized) {
          initial = normalized;
        } else if (mountedRef.current) {
          setStorageWarning('Saved progress could not be read. Starting a new adventure.');
        }
      }
      if (!initial) initial = createInitialState(new Date());
      stateRef.current = initial;
      setState(initial);
      setReady(true);
    })();

    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, []);

  const persist = useCallback((nextState) => {
    saveChainRef.current = saveChainRef.current
      .then(async () => {
        let result;
        try {
          result = await saveStoredState(nextState);
        } catch (error) {
          result = { ok: false, error: error?.message || 'Could not save progress.' };
        }
        if (!mountedRef.current) return;
        if (result && result.ok === false) {
          setStorageWarning(result.error || 'Could not save progress on this device.');
        } else if (result && result.ok) {
          setStorageWarning((current) => (current ? null : current));
        }
      })
      .catch(() => undefined);
  }, []);

  const dispatch = useCallback(
    (action) => {
      const previous = stateRef.current;
      if (!previous) return [];
      const result = applyAction(previous, action);
      if (result.state !== previous) {
        stateRef.current = result.state;
        setState(result.state);
        persist(result.state);
      }
      return result.events || [];
    },
    [persist],
  );

  const reset = useCallback(async () => {
    try {
      await clearStoredState();
    } catch (error) {
      // A fresh state will still be written below.
    }
    const initial = createInitialState(new Date());
    stateRef.current = initial;
    setState(initial);
    persist(initial);
  }, [persist]);

  const dismissStorageWarning = useCallback(() => setStorageWarning(null), []);

  return { state, ready, storageWarning, dispatch, reset, dismissStorageWarning };
}
