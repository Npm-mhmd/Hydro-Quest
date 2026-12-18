import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  getStepsSinceMidnight,
  isPedometerAvailable,
  requestPedometerPermission,
  watchPedometer,
} from '../services/activity';

/**
 * Tracks today's steps while step sync is enabled.
 * - iOS: reads today's total from the pedometer and polls periodically.
 * - Android: listens to live step events and flushes accumulated deltas.
 * - Web: reports "unavailable" gracefully.
 */
export function useStepTracking({ enabled, persistedSteps, dayKey, onSetSteps, onAddSteps }) {
  const [status, setStatus] = useState('off');
  const [liveSteps, setLiveSteps] = useState(persistedSteps || 0);
  const persistedRef = useRef(persistedSteps || 0);
  const onSetRef = useRef(onSetSteps);
  const onAddRef = useRef(onAddSteps);
  persistedRef.current = persistedSteps || 0;
  onSetRef.current = onSetSteps;
  onAddRef.current = onAddSteps;

  useEffect(() => {
    if (status !== 'active') setLiveSteps(persistedSteps || 0);
  }, [persistedSteps, status]);

  useEffect(() => {
    let cancelled = false;
    let stopWatching = () => {};
    let pollId = null;
    let flushId = null;
    let latestRawSteps = 0;
    let flushedDelta = 0;

    if (!enabled) {
      setStatus('off');
      setLiveSteps(persistedRef.current);
      return undefined;
    }

    setStatus('checking');

    (async () => {
      const available = await isPedometerAvailable();
      if (cancelled) return;
      if (!available) {
        setStatus('unavailable');
        return;
      }

      const permission = await requestPedometerPermission();
      if (cancelled) return;
      if (!permission.granted) {
        setStatus(permission.reason === 'denied' ? 'denied' : 'unavailable');
        return;
      }

      if (Platform.OS === 'ios') {
        setStatus('active');
        const load = async () => {
          const steps = await getStepsSinceMidnight();
          if (!cancelled && steps !== null && steps !== undefined) {
            setLiveSteps(steps);
            onSetRef.current(steps);
          }
        };
        await load();
        if (cancelled) return;
        pollId = setInterval(load, 30000);
      } else {
        const base = persistedRef.current;
        setLiveSteps(base);
        setStatus('active');
        stopWatching = watchPedometer((rawSteps) => {
          if (cancelled) return;
          if (rawSteps < latestRawSteps) return;
          latestRawSteps = rawSteps;
          setLiveSteps(base + rawSteps);
        });
        flushId = setInterval(() => {
          if (cancelled) return;
          const pending = latestRawSteps - flushedDelta;
          if (pending > 0) {
            flushedDelta = latestRawSteps;
            onAddRef.current(pending);
          }
        }, 3000);
      }
    })().catch(() => {
      if (!cancelled) setStatus('unavailable');
    });

    return () => {
      cancelled = true;
      stopWatching();
      if (pollId) clearInterval(pollId);
      if (flushId) clearInterval(flushId);
    };
  }, [enabled, dayKey]);

  return { steps: liveSteps, status };
}
