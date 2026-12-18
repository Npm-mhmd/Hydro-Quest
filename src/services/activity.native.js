import { Platform } from 'react-native';
import { Pedometer } from 'expo-sensors';

export const activityPlatform = Platform.OS;

export async function isPedometerAvailable() {
  try {
    return Boolean(await Pedometer.isAvailableAsync());
  } catch (error) {
    return false;
  }
}

export async function requestPedometerPermission() {
  const available = await isPedometerAvailable();
  if (!available) {
    return {
      granted: false,
      available: false,
      reason: 'unavailable',
      message: 'This device does not provide step counting.',
    };
  }
  try {
    const current = await Pedometer.getPermissionsAsync();
    if (current.granted) return { granted: true, available: true, reason: null };
    if (current.canAskAgain === false) {
      return {
        granted: false,
        available: true,
        reason: 'denied',
        message: 'Motion permission is blocked in system settings.',
      };
    }
    const requested = await Pedometer.requestPermissionsAsync();
    return {
      granted: Boolean(requested.granted),
      available: true,
      reason: requested.granted ? null : 'denied',
      message: requested.granted ? null : 'Motion permission was not granted.',
    };
  } catch (error) {
    return {
      granted: false,
      available: true,
      reason: 'error',
      message: error?.message || 'Could not request motion permission.',
    };
  }
}

export async function getStepsSinceMidnight() {
  if (Platform.OS !== 'ios') return null;
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const result = await Pedometer.getStepCountAsync(start, new Date());
    return Math.max(0, Math.floor(Number(result?.steps) || 0));
  } catch (error) {
    return null;
  }
}

export function watchPedometer(onUpdate) {
  try {
    const subscription = Pedometer.watchStepCount((result) => {
      if (typeof onUpdate === 'function') {
        onUpdate(Math.max(0, Math.floor(Number(result?.steps) || 0)));
      }
    });
    return () => {
      try {
        subscription.remove();
      } catch (error) {
        // Ignore cleanup failures.
      }
    };
  } catch (error) {
    return () => {};
  }
}
