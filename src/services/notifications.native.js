import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getReminderMessage, getReminderTimes } from '../domain/game';

export const remindersMode = 'scheduled';

const CHANNEL_ID = 'hydration-reminders';
const REMINDER_KIND = 'hydration-reminder';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch (error) {
  // Ignore handler setup failures (for example in unusual preview environments).
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Hydration reminders',
      description: 'Gentle nudges to drink water and keep your streak alive.',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 100, 200],
      lightColor: '#39D5F2',
      sound: 'default',
    });
  } catch (error) {
    // Channel creation is best-effort; scheduling still works with defaults.
  }
}

export async function ensureNotificationPermission() {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return { granted: true, reason: null };
    if (current.canAskAgain === false) {
      return { granted: false, reason: 'denied', message: 'Notifications are blocked in system settings.' };
    }
    const requested = await Notifications.requestPermissionsAsync();
    if (requested.granted) return { granted: true, reason: null };
    return {
      granted: false,
      reason: requested.canAskAgain === false ? 'denied' : 'not-granted',
      message: 'Notification permission was not granted.',
    };
  } catch (error) {
    return {
      granted: false,
      reason: 'error',
      message: error?.message || 'Could not request notification permission.',
    };
  }
}

export async function cancelHydrationReminders() {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const ours = scheduled.filter(
      (request) =>
        request?.content?.data?.kind === REMINDER_KIND ||
        (typeof request?.identifier === 'string' && request.identifier.startsWith('hydro-reminder-')),
    );
    await Promise.all(
      ours.map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier).catch(() => undefined)),
    );
  } catch (error) {
    // Nothing to cancel if the scheduler is unavailable.
  }
}

export async function syncHydrationReminders(settings, profile) {
  await cancelHydrationReminders();
  if (!settings?.remindersEnabled) {
    return { scheduled: 0, granted: true, mode: remindersMode };
  }

  try {
    await ensureAndroidChannel();
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) {
      return { scheduled: 0, granted: false, mode: remindersMode, reason: 'denied' };
    }

    const times = getReminderTimes(profile.wakeMinutes, profile.bedMinutes, settings.reminderInterval);
    let scheduled = 0;
    for (let index = 0; index < times.length; index += 1) {
      const time = times[index];
      const message = getReminderMessage(index, profile.name);
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: message.title,
            body: message.body,
            data: { kind: REMINDER_KIND },
            sound: 'default',
            ...(Platform.OS === 'android' ? { color: '#39D5F2' } : {}),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: time.hour,
            minute: time.minute,
            ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
          },
        });
        scheduled += 1;
      } catch (scheduleError) {
        // Keep scheduling the remaining times if one fails.
      }
    }
    if (scheduled === 0 && times.length > 0) {
      return {
        scheduled: 0,
        granted: true,
        mode: remindersMode,
        error: 'Could not schedule reminders on this device.',
      };
    }
    return { scheduled, granted: true, mode: remindersMode };
  } catch (error) {
    return {
      scheduled: 0,
      granted: false,
      mode: remindersMode,
      error: error?.message || 'Could not schedule reminders.',
    };
  }
}
