import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import {
  getStepsSinceMidnight,
  isPedometerAvailable,
  requestPedometerPermission,
  watchPedometer,
} from '../services/activity';

const IOS_POLL_INTERVAL_MS = 20000;
const ANDROID_FLUSH_INTERVAL_MS = 2000;

/**
 * Tracks today's steps while step sync is enabled.
 * - iOS: reads today's total from CoreMotion (works while the app was closed)
 *   and refreshes on foreground and periodically.
 * - Android: listens to the hardware step-counter sensor, accumulates real
 *   steps even across background/foreground transitions, and flushes deltas
 *   into persisted state on a short interval plus on background/unmount.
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
    let appStateSub = null;

    // Android session counters (raw events are cumulative since subscription).
    // expo-sensors rebases the hardware counter so the listener's very first
    // sample is always 1 (stepsAtTheBeginning = hardware - 1). Subtract that
    // synthetic baseline so starting/restarting tracking never adds a ghost step.
    let firstSample = true;
    let rawBaseline = 0;
    let sessionRawOffset = 0;
    let latestRawSteps = 0;
    let flushedSessionSteps = 0;
    let sessionTotalSteps = 0;

    if (!enabled) {
      setStatus('off');
      setLiveSteps(persistedRef.current);
      return undefined;
    }

    setStatus('checking');

    const flushAndroidSteps = () => {
      if (cancelled) return;
      const pending = sessionTotalSteps - flushedSessionSteps;
      if (pending > 0) {
        flushedSessionSteps = sessionTotalSteps;
        onAddRef.current(pending);
      }
    };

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
        let loading = false;
        const load = async () => {
          if (cancelled || loading) return;
          loading = true;
          try {
            const steps = await getStepsSinceMidnight();
            if (!cancelled && steps !== null && steps !== undefined) {
              const next = Math.max(0, Math.floor(Number(steps) || 0));
              setLiveSteps(next);
              onSetRef.current(next);
            }
          } finally {
            loading = false;
          }
        };
        await load();
        if (cancelled) return;
        pollId = setInterval(load, IOS_POLL_INTERVAL_MS);
        appStateSub = AppState.addEventListener('change', (nextState) => {
          if (nextState === 'active') load();
        });
      } else {
        const base = persistedRef.current;
        setLiveSteps(base);
        setStatus('active');
        stopWatching = watchPedometer((rawSteps) => {
          if (cancelled) return;
          const raw = Math.max(0, Math.floor(Number(rawSteps) || 0));
          if (firstSample) {
            firstSample = false;
            rawBaseline = raw;
            latestRawSteps = 0;
            return;
          }
          const normalized = Math.max(0, raw - rawBaseline);
          if (normalized < latestRawSteps) {
            // Sensor restarted (for example after a reboot). Keep what we
            // already counted and rebase on the new raw counter instead of
            // freezing the counter.
            sessionRawOffset += latestRawSteps;
            rawBaseline = raw;
            latestRawSteps = 0;
            return;
          }
          latestRawSteps = normalized;
          sessionTotalSteps = sessionRawOffset + latestRawSteps;
          setLiveSteps(base + sessionTotalSteps);
        });
        flushId = setInterval(flushAndroidSteps, ANDROID_FLUSH_INTERVAL_MS);
        appStateSub = AppState.addEventListener('change', (nextState) => {
          // Persist immediately when leaving the app and catch up on return.
          flushAndroidSteps();
        });
      }
    })().catch(() => {
      if (!cancelled) setStatus('unavailable');
    });

    return () => {
      if (!cancelled && Platform.OS !== 'ios') {
        const pending = sessionTotalSteps - flushedSessionSteps;
        if (pending > 0) {
          flushedSessionSteps = sessionTotalSteps;
          onAddRef.current(pending);
        }
      }
      cancelled = true;
      if (appStateSub && typeof appStateSub.remove === 'function') appStateSub.remove();
      stopWatching();
      if (pollId) clearInterval(pollId);
      if (flushId) clearInterval(flushId);
    };
  }, [enabled, dayKey]);

  return { steps: liveSteps, status };
}
