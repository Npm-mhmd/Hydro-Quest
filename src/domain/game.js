'use strict';

/**
 * Hydro Quest game engine.
 *
 * Everything in this file is platform-agnostic and synchronous so it can be
 * shared by native, web, and the Node test suite.
 */

const APP_VERSION = 1;

const MIN_LOG_ML = 10;
const MAX_LOG_ML = 2000;
const MIN_GOAL_ML = 1000;
const MAX_GOAL_ML = 5000;
const MAX_REMINDERS_PER_DAY = 12;
const MAX_MINUTES_IN_DAY = 23 * 60 + 30; // 23:30
const MIN_SCHEDULE_GAP = 60;

const CUP_SIZES = [200, 250, 350, 500];
const REMINDER_INTERVALS = [120, 180, 240, 360];

const DEFAULT_PROFILE = {
  name: 'Hydro Hero',
  baseGoal: 2000,
  cupSize: 250,
  wakeMinutes: 7 * 60,
  bedMinutes: 22 * 60,
};

const DEFAULT_SETTINGS = {
  remindersEnabled: false,
  reminderInterval: 120,
  activitySync: false,
};

const DAILY_QUESTS = [
  {
    id: 'first',
    title: 'First Sip',
    desc: 'Log your first drink of the day',
    icon: 'droplet',
    reward: { xp: 20, coins: 10 },
  },
  {
    id: 'steady',
    title: 'Steady Sipper',
    desc: 'Log 4 drinks today',
    icon: 'cup',
    reward: { xp: 40, coins: 15 },
  },
  {
    id: 'half',
    title: 'Halfway Hero',
    desc: 'Reach 50% of your daily goal',
    icon: 'bolt',
    reward: { xp: 50, coins: 20 },
  },
  {
    id: 'goal',
    title: 'Full Tank',
    desc: 'Reach 100% of your daily goal',
    icon: 'trophy',
    reward: { xp: 80, coins: 30 },
  },
];

const BUDDIES = [
  {
    id: 'pip',
    name: 'Pip',
    species: 'Dew Drop',
    price: 0,
    blurb: 'A brave little droplet ready for adventure.',
  },
  {
    id: 'sprout',
    name: 'Sprout',
    species: 'Leaf Blob',
    price: 60,
    blurb: 'Grows a little greener with every sip.',
  },
  {
    id: 'fizz',
    name: 'Fizz',
    species: 'Bubble Mage',
    price: 120,
    blurb: 'Casts fizzy refresh spells on demand.',
  },
  {
    id: 'nova',
    name: 'Nova',
    species: 'Royal Blob',
    price: 220,
    blurb: 'A shimmering royal of the deep.',
  },
];

const ACHIEVEMENTS = [
  {
    id: 'first_drop',
    title: 'First Drop',
    desc: 'Log your very first drink',
    icon: 'droplet',
    rewardCoins: 10,
    check: (state) => state.logs.length >= 1,
  },
  {
    id: 'goal_getter',
    title: 'Goal Getter',
    desc: 'Complete a daily hydration goal',
    icon: 'trophy',
    rewardCoins: 20,
    check: (state) => Object.keys(state.rewardedDays).length >= 1,
  },
  {
    id: 'steady_sipper',
    title: 'Steady Sipper',
    desc: 'Log 10 drinks in total',
    icon: 'cup',
    rewardCoins: 20,
    check: (state) => state.logs.length >= 10,
  },
  {
    id: 'weather_warrior',
    title: 'Weather Warrior',
    desc: 'Boost a goal for hot weather',
    icon: 'sun',
    rewardCoins: 25,
    check: (state) => hasBonusKind(state, 'weather'),
  },
  {
    id: 'trailblazer',
    title: 'Trailblazer',
    desc: 'Boost a goal for active steps',
    icon: 'bolt',
    rewardCoins: 25,
    check: (state) => hasBonusKind(state, 'activity'),
  },
  {
    id: 'streak_3',
    title: 'Triple Threat',
    desc: 'Reach a 3-day hydration streak',
    icon: 'flame',
    rewardCoins: 30,
    check: (state, ctx) => getStreak(state, ctx.now).best >= 3,
  },
  {
    id: 'buddy_collector',
    title: 'Buddy Collector',
    desc: 'Own 3 pixel buddies',
    icon: 'star',
    rewardCoins: 40,
    check: (state) => state.ownedBuddies.length >= 3,
  },
  {
    id: 'level_5',
    title: 'Lagoon Legend',
    desc: 'Reach level 5',
    icon: 'crown',
    rewardCoins: 50,
    check: (state) => getLevelInfo(state.xp).level >= 5,
  },
  {
    id: 'streak_7',
    title: 'Unstoppable',
    desc: 'Reach a 7-day hydration streak',
    icon: 'flame',
    rewardCoins: 60,
    check: (state, ctx) => getStreak(state, ctx.now).best >= 7,
  },
];

const LEVEL_TITLES = [
  'Dew Drop',
  'Puddle Scout',
  'Stream Strider',
  'River Raider',
  'Lagoon Legend',
  'Tide Breaker',
  'Ocean Oracle',
  'Hydro Hero',
  'Aqua Titan',
  'Legend of the Deep',
];

const REMINDER_MESSAGES = [
  { title: 'SIP CHECK!', body: 'Your buddy is getting thirsty. Grab some water, {name}!' },
  { title: 'HYDRATION QUEST', body: 'Quick side quest: take 5 refreshing sips.' },
  { title: 'STAY FROSTY', body: 'A little water now keeps your streak alive.' },
  { title: 'MANA REFILL', body: 'Refill your bottle and top up your HP, {name}!' },
  { title: 'WATER BREAK', body: 'Step away from the screen and hydrate, hero!' },
  { title: 'DROP THE BEAT', body: 'Time for a sip. You have got this!' },
];

/* -------------------------------------------------------------------------- */
/* Date helpers                                                                */
/* -------------------------------------------------------------------------- */

function pad2(value) {
  return String(value).padStart(2, '0');
}

function toDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === 'number' || typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function toDayKey(value) {
  const date = toDate(value);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function isDayKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function fromDayKey(dayKey) {
  const [year, month, day] = String(dayKey).split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0);
}

function addDaysToKey(dayKey, delta) {
  const date = fromDayKey(dayKey);
  date.setDate(date.getDate() + delta);
  return toDayKey(date);
}

function startOfDay(date) {
  const d = toDate(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function formatClock(minutes, use24Hour = false) {
  const total = ((Math.round(Number(minutes) || 0) % 1440) + 1440) % 1440;
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (use24Hour) return `${pad2(hours)}:${pad2(mins)}`;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${pad2(mins)} ${suffix}`;
}

function formatNumber(value) {
  const rounded = Math.round(Number(value) || 0);
  return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatMlShort(ml) {
  const value = Math.max(0, Math.round(Number(ml) || 0));
  if (value >= 1000) {
    const liters = value / 1000;
    return `${liters.toFixed(value % 1000 === 0 ? 1 : 2)}L`;
  }
  return `${value}ml`;
}

function formatDateLong(dayKey) {
  const date = fromDayKey(dayKey);
  const weekdays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${weekdays[date.getDay()]} ${months[date.getMonth()]} ${date.getDate()}`;
}

function formatDateShort(dayKey) {
  const date = fromDayKey(dayKey);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function formatTimeOfLog(isoString) {
  const date = toDate(isoString);
  return formatClock(date.getHours() * 60 + date.getMinutes());
}

/* -------------------------------------------------------------------------- */
/* Small helpers                                                               */
/* -------------------------------------------------------------------------- */

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return clamp(Math.round(number), min, max);
}

function snapMinutes(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  const snapped = Math.round(number / 30) * 30;
  return clamp(snapped, 0, MAX_MINUTES_IN_DAY);
}

function normalizeSchedule(wakeValue, bedValue, baseWake = DEFAULT_PROFILE.wakeMinutes, baseBed = DEFAULT_PROFILE.bedMinutes) {
  let wake = snapMinutes(wakeValue, baseWake);
  let bed = snapMinutes(bedValue, baseBed);

  if (bed - wake < MIN_SCHEDULE_GAP) {
    if (bed <= wake) {
      wake = Math.max(0, bed - MIN_SCHEDULE_GAP);
    } else {
      bed = Math.min(MAX_MINUTES_IN_DAY, wake + MIN_SCHEDULE_GAP);
    }
    if (bed - wake < MIN_SCHEDULE_GAP) {
      wake = Math.max(0, bed - MIN_SCHEDULE_GAP);
    }
  }
  return { wakeMinutes: wake, bedMinutes: bed };
}

function sanitizeProfile(input, base = DEFAULT_PROFILE) {
  const merged = { ...base, ...(isPlainObject(input) ? input : {}) };
  let name = typeof merged.name === 'string' ? merged.name.trim().replace(/\s+/g, ' ').slice(0, 16) : base.name;
  if (!name) name = 'Hydro Hero';

  let baseGoal = clampInt(merged.baseGoal, MIN_GOAL_ML, MAX_GOAL_ML, base.baseGoal);
  baseGoal = clamp(Math.round(baseGoal / 50) * 50, MIN_GOAL_ML, MAX_GOAL_ML);

  const rawCup = Number(merged.cupSize);
  const cupSize = CUP_SIZES.includes(rawCup) ? rawCup : base.cupSize;
  const { wakeMinutes, bedMinutes } = normalizeSchedule(
    merged.wakeMinutes,
    merged.bedMinutes,
    base.wakeMinutes,
    base.bedMinutes,
  );

  return { name, baseGoal, cupSize, wakeMinutes, bedMinutes };
}

function sanitizeSettings(input, base = DEFAULT_SETTINGS) {
  const merged = { ...base, ...(isPlainObject(input) ? input : {}) };
  const interval = Number(merged.reminderInterval);
  return {
    remindersEnabled: Boolean(merged.remindersEnabled),
    reminderInterval: REMINDER_INTERVALS.includes(interval) ? interval : base.reminderInterval,
    activitySync: Boolean(merged.activitySync),
  };
}

let idCounter = 0;
function makeId(now) {
  idCounter = (idCounter + 1) % 1000000;
  return `${toDate(now).getTime().toString(36)}-${idCounter.toString(36)}`;
}

function getBuddy(id) {
  return BUDDIES.find((buddy) => buddy.id === id) || null;
}

function hasBonusKind(state, kind) {
  if (!state || !isPlainObject(state.bonusesByDay)) return false;
  return Object.values(state.bonusesByDay).some((bonus) => bonus && Number(bonus[kind]) > 0);
}

/* -------------------------------------------------------------------------- */
/* Weather & activity advice                                                   */
/* -------------------------------------------------------------------------- */

function recommendWeatherBonus(feelsLikeC, humidity = 0) {
  const temp = Number(feelsLikeC);
  if (!Number.isFinite(temp) || temp < 26) return 0;
  const hum = Number.isFinite(Number(humidity)) ? Number(humidity) : 0;
  let bonus = Math.ceil((temp - 24) / 2) * 100;
  if (hum >= 70) bonus += 100;
  return Math.min(750, Math.ceil(bonus / 50) * 50);
}

function recommendActivityBonus(steps) {
  const count = Math.max(0, Math.floor(Number(steps) || 0));
  if (count < 1000) return 0;
  return Math.min(500, Math.floor(count / 1000) * 100);
}

function getWeatherInfo(code) {
  const c = Number(code);
  if (!Number.isFinite(c) || c === 0) return { label: 'Clear skies', icon: 'sun' };
  if (c <= 2) return { label: 'Partly cloudy', icon: 'cloud' };
  if (c === 3 || c === 45 || c === 48) return { label: 'Overcast', icon: 'cloud' };
  if (c >= 51 && c <= 57) return { label: 'Drizzle', icon: 'rain' };
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return { label: 'Rainy', icon: 'rain' };
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { label: 'Snowy', icon: 'snow' };
  if (c >= 95) return { label: 'Thunderstorm', icon: 'storm' };
  return { label: 'Mild', icon: 'sun' };
}

/* -------------------------------------------------------------------------- */
/* Reminders                                                                   */
/* -------------------------------------------------------------------------- */

function getReminderTimes(wakeMinutes, bedMinutes, intervalMinutes) {
  const interval = Math.max(30, clampInt(intervalMinutes, 30, 720, DEFAULT_SETTINGS.reminderInterval));
  const { wakeMinutes: wake, bedMinutes: bed } = normalizeSchedule(
    wakeMinutes,
    bedMinutes,
    DEFAULT_PROFILE.wakeMinutes,
    DEFAULT_PROFILE.bedMinutes,
  );
  if (bed - wake < MIN_SCHEDULE_GAP) return [];

  const first = Math.min(wake + 60, bed - 30);
  const last = bed - 30;
  const times = [];
  for (let minutes = first; minutes <= last && times.length < MAX_REMINDERS_PER_DAY; minutes += interval) {
    times.push({
      hour: Math.floor(minutes / 60),
      minute: minutes % 60,
      minutes,
    });
  }
  return times;
}

function getReminderMessage(index, heroName) {
  const template = REMINDER_MESSAGES[Math.abs(Math.round(Number(index) || 0)) % REMINDER_MESSAGES.length];
  const name = heroName && String(heroName).trim() ? String(heroName).trim() : 'hero';
  return {
    title: template.title,
    body: template.body.replace('{name}', name),
  };
}

/* -------------------------------------------------------------------------- */
/* Initial state + normalization                                               */
/* -------------------------------------------------------------------------- */

function createInitialState(now = new Date()) {
  const date = toDate(now);
  return {
    version: APP_VERSION,
    onboarded: false,
    profile: { ...DEFAULT_PROFILE },
    settings: { ...DEFAULT_SETTINGS },
    logs: [],
    goalsByDay: {},
    bonusesByDay: {},
    xp: 0,
    coins: 0,
    ownedBuddies: ['pip'],
    activeBuddy: 'pip',
    achievements: {},
    quests: {},
    rewardedDays: {},
    weather: null,
    stepsByDay: {},
    createdAt: date.toISOString(),
    updatedAt: date.toISOString(),
  };
}

function normalizeState(raw, now = new Date()) {
  if (!isPlainObject(raw) || typeof raw.onboarded !== 'boolean') return null;

  const date = toDate(now);
  const initial = createInitialState(date);
  const profile = sanitizeProfile(raw.profile, initial.profile);
  const settings = sanitizeSettings(raw.settings, initial.settings);

  const logs = [];
  if (Array.isArray(raw.logs)) {
    const seenIds = new Set();
    for (const item of raw.logs) {
      if (!isPlainObject(item) || !isDayKey(item.day)) continue;
      const amount = Number(item.amount);
      if (!Number.isFinite(amount) || amount < MIN_LOG_ML || amount > MAX_LOG_ML) continue;
      const created = toDate(item.createdAt || date);
      let id = typeof item.id === 'string' && item.id ? item.id : makeId(created);
      if (seenIds.has(id)) id = makeId(created);
      seenIds.add(id);
      const xp = Number.isFinite(Number(item.xp))
        ? Math.max(0, Math.round(Number(item.xp)))
        : Math.max(1, Math.round(amount / 10));
      logs.push({
        id,
        amount: Math.round(amount),
        day: item.day,
        createdAt: created.toISOString(),
        xp,
      });
    }
    logs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  const goalsByDay = {};
  if (isPlainObject(raw.goalsByDay)) {
    for (const [day, value] of Object.entries(raw.goalsByDay)) {
      const goal = Number(value);
      if (isDayKey(day) && Number.isFinite(goal) && goal >= 500 && goal <= 8000) {
        goalsByDay[day] = Math.round(goal);
      }
    }
  }

  const bonusesByDay = {};
  if (isPlainObject(raw.bonusesByDay)) {
    for (const [day, value] of Object.entries(raw.bonusesByDay)) {
      if (!isDayKey(day) || !isPlainObject(value)) continue;
      const weather = Math.max(0, Math.round(Number(value.weather) || 0));
      const activity = Math.max(0, Math.round(Number(value.activity) || 0));
      if (weather > 0 || activity > 0) bonusesByDay[day] = { weather, activity };
    }
  }

  const rewardedDays = {};
  if (isPlainObject(raw.rewardedDays)) {
    for (const [day, value] of Object.entries(raw.rewardedDays)) {
      if (isDayKey(day) && value) rewardedDays[day] = true;
    }
  }

  const achievements = {};
  if (isPlainObject(raw.achievements)) {
    for (const achievement of ACHIEVEMENTS) {
      const unlockedAt = raw.achievements[achievement.id];
      if (typeof unlockedAt === 'string' && unlockedAt) {
        achievements[achievement.id] = unlockedAt;
      } else if (unlockedAt) {
        achievements[achievement.id] = date.toISOString();
      }
    }
  }

  const quests = {};
  if (isPlainObject(raw.quests)) {
    const validQuestIds = new Set(DAILY_QUESTS.map((quest) => quest.id));
    for (const [day, value] of Object.entries(raw.quests)) {
      if (!isDayKey(day) || !isPlainObject(value)) continue;
      const claimed = Array.isArray(value.claimed)
        ? Array.from(new Set(value.claimed.filter((id) => validQuestIds.has(id))))
        : [];
      if (claimed.length > 0) quests[day] = { claimed };
    }
  }

  const stepsByDay = {};
  if (isPlainObject(raw.stepsByDay)) {
    for (const [day, value] of Object.entries(raw.stepsByDay)) {
      if (isDayKey(day) && Number.isFinite(Number(value)) && Number(value) > 0) {
        stepsByDay[day] = clampInt(value, 0, 300000, 0);
      }
    }
  }

  const validBuddyIds = new Set(BUDDIES.map((buddy) => buddy.id));
  const ownedBuddies = Array.from(
    new Set([
      'pip',
      ...(Array.isArray(raw.ownedBuddies) ? raw.ownedBuddies.filter((id) => validBuddyIds.has(id)) : []),
    ]),
  );
  const activeBuddy = ownedBuddies.includes(raw.activeBuddy) ? raw.activeBuddy : 'pip';

  let weather = null;
  if (isPlainObject(raw.weather)) {
    const tempC = Number(raw.weather.tempC);
    const feelsLikeC = Number(raw.weather.feelsLikeC);
    const humidity = Number(raw.weather.humidity);
    const code = Number(raw.weather.code);
    if (
      isDayKey(raw.weather.day) &&
      [tempC, feelsLikeC, humidity, code].every(Number.isFinite)
    ) {
      weather = {
        day: raw.weather.day,
        tempC: Math.round(tempC * 10) / 10,
        feelsLikeC: Math.round(feelsLikeC * 10) / 10,
        humidity: clampInt(humidity, 0, 100, 0),
        code: Math.round(code),
        fetchedAt: toDate(raw.weather.fetchedAt || date).toISOString(),
      };
    }
  }

  return {
    ...initial,
    onboarded: raw.onboarded,
    profile,
    settings,
    logs,
    goalsByDay,
    bonusesByDay,
    xp: clampInt(raw.xp, 0, 100000000, 0),
    coins: clampInt(raw.coins, 0, 100000000, 0),
    ownedBuddies,
    activeBuddy,
    achievements,
    quests,
    rewardedDays,
    weather,
    stepsByDay,
    createdAt: toDate(raw.createdAt || date).toISOString(),
    updatedAt: toDate(raw.updatedAt || date).toISOString(),
  };
}

/* -------------------------------------------------------------------------- */
/* Selectors                                                                   */
/* -------------------------------------------------------------------------- */

function getTotalsByDay(state) {
  const totals = {};
  for (const log of state.logs) {
    totals[log.day] = (totals[log.day] || 0) + log.amount;
  }
  return totals;
}

function getBonusesForDay(state, dayKey) {
  const bonus = state.bonusesByDay && state.bonusesByDay[dayKey];
  const weather = Math.max(0, Math.round(Number(bonus && bonus.weather) || 0));
  const activity = Math.max(0, Math.round(Number(bonus && bonus.activity) || 0));
  return { weather, activity, total: weather + activity };
}

function getGoalForDay(state, dayKey) {
  const bonuses = getBonusesForDay(state, dayKey);
  const explicit = state.goalsByDay && Number(state.goalsByDay[dayKey]);
  const goal = explicit > 0 ? explicit : state.profile.baseGoal + bonuses.total;
  return Math.max(500, Math.round(goal));
}

function getDayTotal(state, dayKey, totals) {
  const map = totals || getTotalsByDay(state);
  return map[dayKey] || 0;
}

function getLogsForDay(state, dayKey) {
  return state.logs.filter((log) => log.day === dayKey);
}

function xpForLevel(level) {
  const n = Math.max(0, Math.round(Number(level) || 1) - 1);
  return 50 * n * (n + 1);
}

function getLevelInfo(xp) {
  const totalXp = Math.max(0, Math.round(Number(xp) || 0));
  let level = 1;
  while (xpForLevel(level + 1) <= totalXp && level < 999) level += 1;
  const levelFloor = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - levelFloor);
  return {
    level,
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    xp: totalXp,
    levelFloor,
    nextLevelXp,
    xpInto: totalXp - levelFloor,
    xpNeeded: span,
    progress: clamp((totalXp - levelFloor) / span, 0, 1),
  };
}

function getStreak(state, now = new Date()) {
  const totals = getTotalsByDay(state);
  const todayKey = toDayKey(now);
  const met = (dayKey) => {
    const goal = getGoalForDay(state, dayKey);
    return goal > 0 && (totals[dayKey] || 0) >= goal;
  };

  let current = 0;
  let cursor = todayKey;
  if (!met(todayKey)) cursor = addDaysToKey(todayKey, -1);
  while (met(cursor) && current < 3650) {
    current += 1;
    cursor = addDaysToKey(cursor, -1);
  }

  const metDays = Object.keys(totals)
    .filter(met)
    .sort();
  let best = 0;
  let run = 0;
  let previous = null;
  for (const day of metDays) {
    if (previous && addDaysToKey(previous, 1) === day) run += 1;
    else run = 1;
    if (run > best) best = run;
    previous = day;
  }

  return { current, best: Math.max(best, current) };
}

function getDailyQuests(state, now = new Date()) {
  const todayKey = toDayKey(now);
  const totals = getTotalsByDay(state);
  const total = totals[todayKey] || 0;
  const goal = getGoalForDay(state, todayKey);
  const logsToday = getLogsForDay(state, todayKey);
  const claimed = (state.quests[todayKey] && state.quests[todayKey].claimed) || [];
  const halfGoal = Math.ceil(goal * 0.5);

  return DAILY_QUESTS.map((quest) => {
    let progress = 0;
    let label = '';
    let complete = false;

    if (quest.id === 'first') {
      const count = Math.min(1, logsToday.length);
      progress = count;
      label = `${count} / 1`;
      complete = logsToday.length >= 1;
    } else if (quest.id === 'steady') {
      const count = Math.min(4, logsToday.length);
      progress = count / 4;
      label = `${count} / 4`;
      complete = logsToday.length >= 4;
    } else if (quest.id === 'half') {
      progress = clamp(total / halfGoal, 0, 1);
      label = total >= halfGoal ? 'DONE' : `${Math.floor(progress * 100)}%`;
      complete = total >= halfGoal;
    } else if (quest.id === 'goal') {
      progress = clamp(total / goal, 0, 1);
      label = total >= goal ? 'DONE' : `${Math.floor(progress * 100)}%`;
      complete = total >= goal;
    }

    const isClaimed = claimed.includes(quest.id);
    return {
      ...quest,
      progress: clamp(progress, 0, 1),
      label,
      complete,
      claimed: isClaimed,
      claimable: complete && !isClaimed,
    };
  });
}

function getAchievements(state) {
  return ACHIEVEMENTS.map((achievement) => ({
    id: achievement.id,
    title: achievement.title,
    desc: achievement.desc,
    icon: achievement.icon,
    rewardCoins: achievement.rewardCoins,
    unlocked: Boolean(state.achievements && state.achievements[achievement.id]),
    unlockedAt: (state.achievements && state.achievements[achievement.id]) || null,
  }));
}

function getTodayStats(state, now = new Date()) {
  const todayKey = toDayKey(now);
  const totals = getTotalsByDay(state);
  const total = totals[todayKey] || 0;
  const goal = getGoalForDay(state, todayKey);
  const bonuses = getBonusesForDay(state, todayKey);
  const logs = getLogsForDay(state, todayKey).slice().reverse();
  return {
    todayKey,
    total,
    goal,
    baseGoal: state.profile.baseGoal,
    bonuses,
    pct: clamp(total / goal, 0, 1),
    pctRaw: goal > 0 ? Math.round((total / goal) * 100) : 0,
    remaining: Math.max(0, goal - total),
    goalMet: total >= goal,
    logs,
    logCount: logs.length,
  };
}

function getWeekStats(state, now = new Date(), days = 7) {
  const count = Math.max(1, Math.round(Number(days) || 7));
  const todayKey = toDayKey(now);
  const totals = getTotalsByDay(state);
  const weekdayLabels = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const result = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const dayKey = addDaysToKey(todayKey, -offset);
    const total = totals[dayKey] || 0;
    const goal = getGoalForDay(state, dayKey);
    result.push({
      dayKey,
      weekday: weekdayLabels[fromDayKey(dayKey).getDay()],
      shortDate: formatDateShort(dayKey),
      total,
      goal,
      pct: clamp(total / goal, 0, 1),
      pctRaw: Math.round((total / goal) * 100),
      met: total >= goal,
      isToday: dayKey === todayKey,
    });
  }
  return result;
}

function getOverallStats(state, now = new Date()) {
  const todayKey = toDayKey(now);
  const totals = getTotalsByDay(state);
  const week = getWeekStats(state, now, 7);
  const weekTotal = week.reduce((sum, day) => sum + day.total, 0);

  let goalsHit = 0;
  let totalLogged = 0;
  let activeDays = 0;
  for (const [day, total] of Object.entries(totals)) {
    totalLogged += total;
    if (total > 0) activeDays += 1;
    if (day <= todayKey && total >= getGoalForDay(state, day)) goalsHit += 1;
  }

  const streak = getStreak(state, now);
  return {
    todayKey,
    week,
    weekTotal,
    weekAverage: Math.round(weekTotal / 7),
    goalsHit,
    totalLogged,
    totalLogs: state.logs.length,
    activeDays,
    streak,
    level: getLevelInfo(state.xp),
    logCountToday: (totals[todayKey] || 0) > 0 ? getLogsForDay(state, todayKey).length : 0,
    stepsToday: state.stepsByDay[todayKey] || 0,
  };
}

function getTodayWeather(state, now = new Date()) {
  const todayKey = toDayKey(now);
  if (!state.weather || state.weather.day !== todayKey) return null;
  return {
    ...state.weather,
    info: getWeatherInfo(state.weather.code),
    recommendedBonus: recommendWeatherBonus(state.weather.feelsLikeC, state.weather.humidity),
  };
}

/**
 * Current-day goal bonuses derived from today's weather and real step count.
 * The daily goal is adjusted automatically from these values.
 */
function getRecommendedBonuses(state, now = new Date()) {
  const todayKey = toDayKey(now);
  const weatherToday = getTodayWeather(state, now);
  const weather = weatherToday ? Math.max(0, Math.round(Number(weatherToday.recommendedBonus) || 0)) : 0;
  const steps = (state && state.stepsByDay && state.stepsByDay[todayKey]) || 0;
  const activity = recommendActivityBonus(steps);
  return { weather, activity, total: weather + activity };
}

/**
 * Recomputes today's stored boost values and goal from the weather forecast and
 * recorded steps. Past days remain untouched.
 */
function applyAutoBonuses(state, now) {
  const todayKey = toDayKey(now);
  const previous = getBonusesForDay(state, todayKey);
  const next = getRecommendedBonuses(state, now);
  const bonusesByDay = { ...(state.bonusesByDay || {}) };
  if (next.weather > 0 || next.activity > 0) {
    bonusesByDay[todayKey] = { weather: next.weather, activity: next.activity };
  } else {
    delete bonusesByDay[todayKey];
  }
  const baseGoal = Number(state.profile && state.profile.baseGoal) || DEFAULT_PROFILE.baseGoal;
  const goal = Math.max(MIN_GOAL_ML, Math.round(baseGoal + next.total));
  const goalsByDay = { ...(state.goalsByDay || {}), [todayKey]: goal };
  return {
    state: { ...state, bonusesByDay, goalsByDay },
    previous,
    next,
    goal,
    changed: previous.weather !== next.weather || previous.activity !== next.activity,
  };
}

function getStepsUpdateResult(prevState, nextSteps, now) {
  const todayKey = toDayKey(now);
  const existing = (prevState.stepsByDay && prevState.stepsByDay[todayKey]) || 0;
  const steps = clampInt(nextSteps, 0, 300000, 0);
  if (steps === existing) return noop(prevState);

  const withSteps = {
    ...prevState,
    stepsByDay: { ...prevState.stepsByDay, [todayKey]: steps },
  };
  const synced = applyAutoBonuses(withSteps, now);
  let next = synced.state;
  const events = [];
  const bonusDelta = synced.next.activity - synced.previous.activity;
  if (bonusDelta !== 0) {
    events.push({
      type: 'bonus',
      tone: bonusDelta > 0 ? 'success' : 'info',
      title: bonusDelta > 0 ? 'GOAL BOOSTED!' : 'GOAL UPDATED',
      body:
        bonusDelta > 0
          ? `+${bonusDelta} ML from ${formatNumber(steps)} steps. Today's goal: ${formatNumber(synced.goal)} ML.`
          : `Activity boost is now +${synced.next.activity} ML. Today's goal: ${formatNumber(synced.goal)} ML.`,
    });
  }
  const achieved = evaluateAchievements(next, { now, todayKey });
  next = achieved.state;
  events.push(...achieved.events);
  return { state: withUpdatedAt(next, now), events };
}

function getTodayProgressPercent(state, now = new Date()) {
  const todayKey = toDayKey(now);
  const totals = getTotalsByDay(state);
  const goal = getGoalForDay(state, todayKey);
  return clamp(Math.round(((totals[todayKey] || 0) / goal) * 100), 0, 999);
}

/* -------------------------------------------------------------------------- */
/* Achievements + reducer                                                      */
/* -------------------------------------------------------------------------- */

function evaluateAchievements(state, ctx) {
  let next = state;
  const events = [];
  for (const achievement of ACHIEVEMENTS) {
    if (next.achievements[achievement.id]) continue;
    let passed = false;
    try {
      passed = Boolean(achievement.check(next, ctx));
    } catch (error) {
      passed = false;
    }
    if (!passed) continue;
    next = {
      ...next,
      coins: next.coins + achievement.rewardCoins,
      achievements: {
        ...next.achievements,
        [achievement.id]: ctx.now.toISOString(),
      },
    };
    events.push({
      type: 'achievement',
      tone: 'gold',
      title: 'BADGE UNLOCKED!',
      body: `${achievement.title} • +${achievement.rewardCoins} coins`,
      achievementId: achievement.id,
    });
  }
  return { state: next, events };
}

function getLevelUpEvents(previousXp, nextXp) {
  const before = getLevelInfo(previousXp);
  const after = getLevelInfo(nextXp);
  if (after.level <= before.level) return [];
  return [
    {
      type: 'level_up',
      tone: 'gold',
      title: 'LEVEL UP!',
      body: `Level ${after.level} • ${after.title}`,
      level: after.level,
    },
  ];
}

function withUpdatedAt(state, now) {
  return { ...state, version: APP_VERSION, updatedAt: now.toISOString() };
}

function noop(prevState, events = []) {
  return { state: prevState, events };
}

function applyAction(prevState, action) {
  if (!prevState || !isPlainObject(action)) return noop(prevState);
  const now = toDate(action.now);
  const todayKey = toDayKey(now);

  switch (action.type) {
    case 'COMPLETE_ONBOARDING': {
      const profile = sanitizeProfile(action.profile, prevState.profile || DEFAULT_PROFILE);
      const settings = sanitizeSettings(action.settings, prevState.settings || DEFAULT_SETTINGS);
      let next = {
        ...prevState,
        onboarded: true,
        profile,
        settings,
        goalsByDay: { ...prevState.goalsByDay, [todayKey]: profile.baseGoal },
      };
      const events = [
        {
          type: 'toast',
          tone: 'success',
          title: 'QUEST STARTED!',
          body: `Daily goal set to ${formatNumber(profile.baseGoal)} ML. Let's hydrate!`,
        },
      ];
      return { state: withUpdatedAt(next, now), events };
    }

    case 'ADD_WATER': {
      if (!prevState.onboarded) return noop(prevState);
      const rawAmount = Number(action.amount);
      if (!Number.isFinite(rawAmount) || rawAmount < MIN_LOG_ML || rawAmount > MAX_LOG_ML) {
        return noop(prevState, [
          {
            type: 'toast',
            tone: 'error',
            title: 'INVALID SIP',
            body: `Enter an amount between ${MIN_LOG_ML} and ${formatNumber(MAX_LOG_ML)} ML.`,
          },
        ]);
      }
      const amount = Math.round(rawAmount);
      const goal = getGoalForDay(prevState, todayKey);
      const totals = getTotalsByDay(prevState);
      const previousTotal = totals[todayKey] || 0;
      const newTotal = previousTotal + amount;
      const xpGain = Math.max(1, Math.round(amount / 10));

      const log = {
        id: makeId(now),
        amount,
        day: todayKey,
        createdAt: now.toISOString(),
        xp: xpGain,
      };

      let next = {
        ...prevState,
        logs: [...prevState.logs, log],
        xp: prevState.xp + xpGain,
        goalsByDay:
          prevState.goalsByDay[todayKey] === undefined
            ? { ...prevState.goalsByDay, [todayKey]: goal }
            : prevState.goalsByDay,
        rewardedDays: { ...prevState.rewardedDays },
      };

      const events = [
        {
          type: 'log',
          tone: 'success',
          title: `+${formatNumber(amount)} ML`,
          body: `+${xpGain} XP`,
        },
      ];

      if (!next.rewardedDays[todayKey] && newTotal >= goal) {
        next.coins += 15;
        next.xp += 80;
        next.rewardedDays[todayKey] = true;
        events[0].body = `+${xpGain} XP`;
        events.push({
          type: 'goal_complete',
          tone: 'gold',
          title: 'GOAL COMPLETE!',
          body: '+80 XP bonus • +15 coins',
        });
      }

      const achieved = evaluateAchievements(next, { now, todayKey });
      next = achieved.state;
      events.push(...achieved.events);
      events.push(...getLevelUpEvents(prevState.xp, next.xp));
      next = withUpdatedAt(next, now);
      return { state: next, events };
    }

    case 'UNDO_LAST': {
      if (!prevState.onboarded) return noop(prevState);
      if (prevState.logs.length === 0) {
        return noop(prevState, [
          { type: 'toast', tone: 'info', title: 'NOTHING TO UNDO', body: 'Your log is already empty.' },
        ]);
      }
      const lastLog = prevState.logs[prevState.logs.length - 1];
      if (lastLog.day !== todayKey) {
        return noop(prevState, [
          {
            type: 'toast',
            tone: 'info',
            title: 'PAST DAY SEALED',
            body: "Only today's most recent sip can be undone.",
          },
        ]);
      }
      const xpLoss = Math.max(0, Number(lastLog.xp) || 0);
      const next = withUpdatedAt(
        {
          ...prevState,
          logs: prevState.logs.slice(0, -1),
          xp: Math.max(0, prevState.xp - xpLoss),
        },
        now,
      );
      return {
        state: next,
        events: [
          {
            type: 'undo',
            tone: 'info',
            title: 'SIP UNDONE',
            body: `-${formatNumber(lastLog.amount)} ML • -${xpLoss} XP`,
          },
        ],
      };
    }

    case 'CLAIM_QUEST': {
      if (!prevState.onboarded) return noop(prevState);
      const questId = action.questId;
      const quest = getDailyQuests(prevState, now).find((item) => item.id === questId);
      if (!quest) return noop(prevState);
      if (quest.claimed) {
        return noop(prevState, [
          { type: 'toast', tone: 'info', title: 'ALREADY CLAIMED', body: 'Come back tomorrow for new quests.' },
        ]);
      }
      if (!quest.complete) {
        return noop(prevState, [
          { type: 'toast', tone: 'info', title: 'QUEST IN PROGRESS', body: quest.desc },
        ]);
      }

      const existingClaimed =
        (prevState.quests[todayKey] && prevState.quests[todayKey].claimed) || [];
      let next = {
        ...prevState,
        quests: {
          ...prevState.quests,
          [todayKey]: { claimed: [...existingClaimed, questId] },
        },
        xp: prevState.xp + quest.reward.xp,
        coins: prevState.coins + quest.reward.coins,
      };
      const events = [
        {
          type: 'quest',
          tone: 'gold',
          title: 'QUEST CLEARED!',
          body: `${quest.title} • +${quest.reward.xp} XP • +${quest.reward.coins} coins`,
        },
      ];
      const achieved = evaluateAchievements(next, { now, todayKey });
      next = achieved.state;
      events.push(...achieved.events);
      events.push(...getLevelUpEvents(prevState.xp, next.xp));
      next = withUpdatedAt(next, now);
      return { state: next, events };
    }

    case 'BUY_BUDDY': {
      if (!prevState.onboarded) return noop(prevState);
      const buddy = getBuddy(action.buddyId);
      if (!buddy) return noop(prevState);
      if (prevState.ownedBuddies.includes(buddy.id)) {
        return noop(prevState, [
          { type: 'toast', tone: 'info', title: 'ALREADY OWNED', body: `${buddy.name} is already in your squad.` },
        ]);
      }
      if (prevState.coins < buddy.price) {
        return noop(prevState, [
          {
            type: 'toast',
            tone: 'error',
            title: 'NOT ENOUGH COINS',
            body: `You need ${buddy.price - prevState.coins} more coins for ${buddy.name}.`,
          },
        ]);
      }
      let next = {
        ...prevState,
        coins: prevState.coins - buddy.price,
        ownedBuddies: [...prevState.ownedBuddies, buddy.id],
        activeBuddy: buddy.id,
      };
      const events = [
        {
          type: 'shop',
          tone: 'gold',
          title: 'BUDDY UNLOCKED!',
          body: `${buddy.name} joined your squad and is ready to splash!`,
        },
      ];
      const achieved = evaluateAchievements(next, { now, todayKey });
      next = achieved.state;
      events.push(...achieved.events);
      next = withUpdatedAt(next, now);
      return { state: next, events };
    }

    case 'EQUIP_BUDDY': {
      if (!prevState.onboarded) return noop(prevState);
      const buddy = getBuddy(action.buddyId);
      if (!buddy || !prevState.ownedBuddies.includes(buddy.id)) return noop(prevState);
      if (prevState.activeBuddy === buddy.id) return noop(prevState);
      const next = withUpdatedAt({ ...prevState, activeBuddy: buddy.id }, now);
      return {
        state: next,
        events: [
          { type: 'equip', tone: 'info', title: 'BUDDY EQUIPPED', body: `${buddy.name} is ready to splash!` },
        ],
      };
    }

    case 'UPDATE_PROFILE': {
      if (!prevState.onboarded) return noop(prevState);
      const patch = isPlainObject(action.profile) ? action.profile : {};
      const profile = sanitizeProfile({ ...prevState.profile, ...patch }, prevState.profile);
      const bonuses = getBonusesForDay(prevState, todayKey);
      const next = withUpdatedAt(
        {
          ...prevState,
          profile,
          goalsByDay: {
            ...prevState.goalsByDay,
            [todayKey]: profile.baseGoal + bonuses.total,
          },
        },
        now,
      );
      return { state: next, events: [] };
    }

    case 'UPDATE_SETTINGS': {
      if (!prevState.onboarded) return noop(prevState);
      const patch = isPlainObject(action.settings) ? action.settings : {};
      const settings = sanitizeSettings({ ...prevState.settings, ...patch }, prevState.settings);
      if (
        settings.remindersEnabled === prevState.settings.remindersEnabled &&
        settings.reminderInterval === prevState.settings.reminderInterval &&
        settings.activitySync === prevState.settings.activitySync
      ) {
        return noop(prevState);
      }
      return { state: withUpdatedAt({ ...prevState, settings }, now), events: [] };
    }

    case 'APPLY_BONUS': {
      if (!prevState.onboarded) return noop(prevState);
      const kind = action.kind;
      if (kind !== 'weather' && kind !== 'activity') return noop(prevState);

      const bonuses = getBonusesForDay(prevState, todayKey);
      if (bonuses[kind] > 0) {
        return noop(prevState, [
          {
            type: 'toast',
            tone: 'info',
            title: 'BOOST ALREADY ACTIVE',
            body: `Today's ${kind} boost is already part of your goal.`,
          },
        ]);
      }

      let recommended = 0;
      if (kind === 'weather') {
        const todayWeather = getTodayWeather(prevState, now);
        if (!todayWeather) {
          return noop(prevState, [
            {
              type: 'toast',
              tone: 'error',
              title: 'FORECAST NEEDED',
              body: 'Scan today’s local weather before applying a heat boost.',
            },
          ]);
        }
        recommended = todayWeather.recommendedBonus;
        if (recommended <= 0) {
          return noop(prevState, [
            {
              type: 'toast',
              tone: 'info',
              title: 'NO BOOST NEEDED',
              body: 'Conditions are mild. Your regular goal is perfect today.',
            },
          ]);
        }
      } else {
        const steps = (prevState.stepsByDay && prevState.stepsByDay[todayKey]) || 0;
        recommended = recommendActivityBonus(steps);
        if (recommended <= 0) {
          return noop(prevState, [
            {
              type: 'toast',
              tone: 'info',
              title: 'KEEP MOVING',
              body: 'Walk 1,000 steps to unlock an activity goal boost.',
            },
          ]);
        }
      }

      const synced = applyAutoBonuses(prevState, now);
      let next = synced.state;
      const events = [
        {
          type: 'bonus',
          tone: kind === 'weather' ? 'amber' : 'success',
          title: 'GOAL BOOSTED!',
          body: `+${recommended} ML added from ${kind === 'weather' ? 'today’s forecast' : 'your steps'}. Today's goal: ${formatNumber(synced.goal)} ML.`,
        },
      ];
      const achieved = evaluateAchievements(next, { now, todayKey });
      next = achieved.state;
      events.push(...achieved.events);
      next = withUpdatedAt(next, now);
      return { state: next, events };
    }

    case 'SET_WEATHER': {
      if (!prevState.onboarded) return noop(prevState);
      const raw = action.weather;
      if (!isPlainObject(raw)) return noop(prevState);
      const tempC = Number(raw.tempC);
      const feelsLikeC = Number(raw.feelsLikeC);
      const humidity = Number(raw.humidity);
      const code = Number(raw.code);
      if (![tempC, feelsLikeC, humidity, code].every(Number.isFinite)) {
        return noop(prevState, [
          { type: 'toast', tone: 'error', title: 'FORECAST ERROR', body: 'Weather data was incomplete. Try again.' },
        ]);
      }
      const weather = {
        day: todayKey,
        tempC: Math.round(tempC * 10) / 10,
        feelsLikeC: Math.round(feelsLikeC * 10) / 10,
        humidity: clampInt(humidity, 0, 100, 0),
        code: Math.round(code),
        fetchedAt: now.toISOString(),
      };
      const recommended = recommendWeatherBonus(weather.feelsLikeC, weather.humidity);
      const info = getWeatherInfo(weather.code);
      const synced = applyAutoBonuses({ ...prevState, weather }, now);
      let next = synced.state;
      const events = [
        {
          type: 'weather',
          tone: 'info',
          title: 'FORECAST SYNCED',
          body:
            recommended > 0
              ? `${info.label}, feels like ${Math.round(weather.feelsLikeC)}°C. +${recommended} ML heat boost applied automatically. Today's goal: ${formatNumber(synced.goal)} ML.`
              : `${info.label}, feels like ${Math.round(weather.feelsLikeC)}°C. Today's goal is ${formatNumber(synced.goal)} ML.`,
        },
      ];
      const achieved = evaluateAchievements(next, { now, todayKey });
      next = achieved.state;
      events.push(...achieved.events);
      return { state: withUpdatedAt(next, now), events };
    }

    case 'SET_STEPS': {
      if (!prevState.onboarded) return noop(prevState);
      const steps = clampInt(action.steps, 0, 300000, NaN);
      if (!Number.isFinite(steps)) return noop(prevState);
      return getStepsUpdateResult(prevState, steps, now);
    }

    case 'ADD_STEPS': {
      if (!prevState.onboarded) return noop(prevState);
      const delta = clampInt(action.delta, 0, 300000, 0);
      if (delta <= 0) return noop(prevState);
      const existing = (prevState.stepsByDay && prevState.stepsByDay[todayKey]) || 0;
      const steps = clamp(existing + delta, 0, 300000);
      if (steps === existing) return noop(prevState);
      return getStepsUpdateResult(prevState, steps, now);
    }

    case 'RESET_ALL': {
      return { state: createInitialState(now), events: [] };
    }

    default:
      return noop(prevState);
  }
}

module.exports = {
  APP_VERSION,
  MIN_LOG_ML,
  MAX_LOG_ML,
  MIN_GOAL_ML,
  MAX_GOAL_ML,
  CUP_SIZES,
  REMINDER_INTERVALS,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  DAILY_QUESTS,
  BUDDIES,
  ACHIEVEMENTS,
  LEVEL_TITLES,
  REMINDER_MESSAGES,
  toDate,
  toDayKey,
  isDayKey,
  fromDayKey,
  addDaysToKey,
  startOfDay,
  formatClock,
  formatNumber,
  formatMlShort,
  formatDateLong,
  formatDateShort,
  formatTimeOfLog,
  getBuddy,
  recommendWeatherBonus,
  recommendActivityBonus,
  getWeatherInfo,
  getReminderTimes,
  getReminderMessage,
  createInitialState,
  normalizeState,
  applyAction,
  getTotalsByDay,
  getBonusesForDay,
  getGoalForDay,
  getDayTotal,
  getLogsForDay,
  xpForLevel,
  getLevelInfo,
  getStreak,
  getDailyQuests,
  getAchievements,
  getTodayStats,
  getWeekStats,
  getOverallStats,
  getTodayWeather,
  getRecommendedBonuses,
  getTodayProgressPercent,
};
