import { getReminderMessage, getReminderTimes } from '../domain/game';

export const remindersMode = 'browser-tab';

let timers = [];
let activeScheduleKey = null;

function clearTimers() {
  for (const timer of timers) {
    try {
      clearTimeout(timer);
    } catch (error) {
      // Ignore.
    }
  }
  timers = [];
}

function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function ensureNotificationPermission() {
  if (!notificationsSupported()) {
    return {
      granted: false,
      reason: 'unsupported',
      message: 'This browser does not support desktop notifications.',
    };
  }
  try {
    if (Notification.permission === 'granted') return { granted: true, reason: null };
    if (Notification.permission === 'denied') {
      return { granted: false, reason: 'denied', message: 'Notifications are blocked in browser settings.' };
    }
    const result = await Notification.requestPermission();
    if (result === 'granted') return { granted: true, reason: null };
    return {
      granted: false,
      reason: result === 'denied' ? 'denied' : 'not-granted',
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
  activeScheduleKey = null;
  clearTimers();
}

function scheduleDaily({ time, index, profile, name }) {
  const now = new Date();
  const target = new Date(now);
  target.setHours(time.hour, time.minute, 0, 0);
  let delay = target.getTime() - now.getTime();
  if (delay < 1000) delay += 24 * 60 * 60 * 1000;

  const timer = setTimeout(() => {
    timers = timers.filter((item) => item !== timer);
    try {
      if (notificationsSupported() && Notification.permission === 'granted') {
        const message = getReminderMessage(index, profile.name);
        // eslint-disable-next-line no-new
        new Notification(message.title, {
          body: message.body,
          tag: `hydro-reminder-${index}`,
        });
      }
    } catch (error) {
      // Notification construction can fail on some browsers; keep rescheduling quietly.
    }
    if (name === activeScheduleKey) {
      timers.push(scheduleDaily({ time, index, profile, name }));
    }
  }, delay);
  return timer;
}

export async function syncHydrationReminders(settings, profile) {
  await cancelHydrationReminders();
  if (!settings?.remindersEnabled) {
    return { scheduled: 0, granted: true, mode: remindersMode };
  }
  if (!notificationsSupported()) {
    return { scheduled: 0, granted: false, mode: remindersMode, reason: 'unsupported' };
  }
  if (Notification.permission !== 'granted') {
    return { scheduled: 0, granted: false, mode: remindersMode, reason: 'denied' };
  }

  const times = getReminderTimes(profile.wakeMinutes, profile.bedMinutes, settings.reminderInterval);
  const scheduleKey = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  activeScheduleKey = scheduleKey;
  for (let index = 0; index < times.length; index += 1) {
    timers.push(scheduleDaily({ time: times[index], index, profile, name: scheduleKey }));
  }
  return { scheduled: times.length, granted: true, mode: remindersMode };
}

export async function sendTestHydrationNotification(profile) {
  const permission = await ensureNotificationPermission();
  if (!permission.granted) {
    return { ok: false, error: permission.message || 'Notification permission was not granted.' };
  }
  try {
    const name = profile && profile.name ? String(profile.name).trim() : 'hero';
    // eslint-disable-next-line no-new
    new Notification('HYDRATION CHECK!', {
      body: `Hey ${name}, time for a refreshing sip. Your buddy is cheering for you!`,
      tag: 'hydro-reminder-test',
    });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.message || 'Could not send a test notification.' };
  }
}
