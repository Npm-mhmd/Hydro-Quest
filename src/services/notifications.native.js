import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getReminderMessage, getReminderTimes } from '../domain/game';

export const remindersMode = 'scheduled';

// A new channel id guarantees Android applies the MAX importance / public
// lock-screen visibility even for users upgrading from an older build
// (Android channel settings are immutable once created).
const CHANNEL_ID = 'hydration-reminders-v2';
const LEGACY_CHANNEL_ID = 'hydration-reminders';
const REMINDER_KIND = 'hydration-reminder';
const REMINDER_PREFIX = 'hydro-reminder-';
const NOTIFICATION_COLOR = '#35D6F4';
const VIBRATION_PATTERN = [0, 250, 200, 250];

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.MAX,
    }),
  });
} catch (error) {
  // Ignore handler setup failures (for example in unusual preview environments).
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  try {
    if (typeof Notifications.deleteNotificationChannelAsync === 'function') {
      await Notifications.deleteNotificationChannelAsync(LEGACY_CHANNEL_ID).catch(() => undefined);
    }
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Hydration alerts',
      description: 'Heads-up hydration nudges that pop up on your lock screen and home screen.',
      importance: Notifications.AndroidImportance.MAX,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
      showBadge: true,
      enableLights: true,
      lightColor: NOTIFICATION_COLOR,
      enableVibrate: true,
      vibrationPattern: VIBRATION_PATTERN,
      sound: 'default',
    });
  } catch (error) {
    // Channel creation is best-effort; scheduling still works with defaults.
  }
}

export async function ensureNotificationPermission() {
  try {
    await ensureAndroidChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return { granted: true, reason: null };
    if (current.canAskAgain === false) {
      return { granted: false, reason: 'denied', message: 'Notifications are blocked in system settings.' };
    }
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
        allowDisplayInCarPlay: true,
      },
    });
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

function buildContent(message, extraData = {}) {
  return {
    title: message.title,
    body: message.body,
    data: { kind: REMINDER_KIND, ...extraData },
    sound: 'default',
    priority: Notifications.AndroidNotificationPriority.MAX,
    vibrate: VIBRATION_PATTERN,
    autoDismiss: true,
    ...(Platform.OS === 'android' ? { color: NOTIFICATION_COLOR } : {}),
  };
}

export async function cancelHydrationReminders() {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const ours = scheduled.filter(
      (request) =>
        request?.content?.data?.kind === REMINDER_KIND ||
        (typeof request?.identifier === 'string' && request.identifier.startsWith(REMINDER_PREFIX)),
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
          content: buildContent(message),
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

/**
 * Fires a real system notification immediately so the user can verify that
 * heads-up / lock-screen alerts are working on their phone.
 */
export async function sendTestHydrationNotification(profile) {
  try {
    const permission = await ensureNotificationPermission();
    if (!permission.granted) {
      return { ok: false, error: permission.message || 'Notification permission was not granted.' };
    }
    await ensureAndroidChannel();
    const name = profile && profile.name ? String(profile.name).trim() : 'hero';
    const id = await Notifications.scheduleNotificationAsync({
      content: buildContent(
        {
          title: 'HYDRATION CHECK!',
          body: `Hey ${name}, time for a refreshing sip. Your buddy is cheering for you!`,
        },
        { test: true },
      ),
      trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
    });
    return { ok: true, id };
  } catch (error) {
    return { ok: false, error: error?.message || 'Could not send a test notification.' };
  }
}
