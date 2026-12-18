export const activityPlatform = 'web';

export async function isPedometerAvailable() {
  return false;
}

export async function requestPedometerPermission() {
  return {
    granted: false,
    available: false,
    reason: 'unsupported',
    message: 'Step sync uses your phone’s pedometer and is available in the iOS and Android app.',
  };
}

export async function getStepsSinceMidnight() {
  return null;
}

export function watchPedometer() {
  return () => {};
}
