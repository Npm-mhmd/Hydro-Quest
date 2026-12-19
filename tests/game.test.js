'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('../src/domain/game');

const DAY1 = new Date(2026, 11, 10, 9, 0, 0); // local time, Thu Dec 10 2026
const DAY2 = new Date(2026, 11, 11, 9, 0, 0);
const DAY3 = new Date(2026, 11, 12, 9, 0, 0);
const DAY4 = new Date(2026, 11, 13, 9, 0, 0);

function onboard(overrides = {}, now = DAY1) {
  const initial = game.createInitialState(now);
  return game.applyAction(initial, {
    type: 'COMPLETE_ONBOARDING',
    now,
    profile: { name: 'Tester', baseGoal: 2000, cupSize: 250, ...overrides },
  }).state;
}

function run(state, action) {
  return game.applyAction(state, action);
}

test('initial state + onboarding start a clean quest', () => {
  const initial = game.createInitialState(DAY1);
  assert.equal(initial.onboarded, false);
  assert.equal(initial.xp, 0);
  assert.deepEqual(initial.ownedBuddies, ['pip']);
  assert.equal(initial.activeBuddy, 'pip');

  const result = game.applyAction(initial, {
    type: 'COMPLETE_ONBOARDING',
    now: DAY1,
    profile: { name: '  Aqua   Fox  ', baseGoal: 2300, cupSize: 350, wakeMinutes: 420, bedMinutes: 1320 },
  });
  assert.equal(result.state.onboarded, true);
  assert.equal(result.state.profile.name, 'Aqua Fox');
  assert.equal(result.state.profile.baseGoal, 2300);
  assert.equal(result.state.profile.cupSize, 350);
  assert.equal(result.state.goalsByDay['2026-12-10'], 2300);
  assert.equal(result.events[0].type, 'toast');
});

test('adding water awards XP and crossing the goal awards the bonus only once', () => {
  let state = onboard();
  let result = run(state, { type: 'ADD_WATER', amount: 250, now: DAY1 });
  state = result.state;
  assert.equal(game.getTodayStats(state, DAY1).total, 250);
  assert.equal(state.xp, 25);
  assert.equal(state.coins, 10); // first_drop badge
  assert.equal(state.achievements.first_drop !== undefined, true);

  state = run(state, { type: 'ADD_WATER', amount: 1750, now: DAY1 }).state;
  assert.equal(game.getTodayStats(state, DAY1).goalMet, true);
  assert.equal(state.rewardedDays['2026-12-10'], true);
  assert.equal(state.coins, 10 + 15 + 20); // first drop + goal bonus + goal_getter badge
  // 25 + 175 + 80 goal bonus = 280 xp
  assert.equal(state.xp, 280);
  assert.equal(game.getLevelInfo(state.xp).level, 2);

  // Another drink over the goal should not pay the goal bonus again.
  const xpBefore = state.xp;
  const coinsBefore = state.coins;
  state = run(state, { type: 'ADD_WATER', amount: 250, now: DAY1 }).state;
  assert.equal(state.xp, xpBefore + 25);
  assert.equal(state.coins, coinsBefore);
});

test('undo removes only the latest log XP and blocks double goal farming', () => {
  let state = onboard();
  state = run(state, { type: 'ADD_WATER', amount: 2000, now: DAY1 }).state;
  assert.equal(state.rewardedDays['2026-12-10'], true);
  const xpWithGoal = state.xp; // 200 + 80
  const coinsWithGoal = state.coins;

  const undo = run(state, { type: 'UNDO_LAST', now: DAY1 });
  state = undo.state;
  assert.equal(undo.events[0].title, 'SIP UNDONE');
  assert.equal(game.getTodayStats(state, DAY1).total, 0);
  assert.equal(state.xp, xpWithGoal - 200);
  assert.equal(state.coins, coinsWithGoal);
  assert.equal(game.getStreak(state, DAY1).current, 0);

  // Re-adding the water earns log XP again but never the goal bonus twice.
  state = run(state, { type: 'ADD_WATER', amount: 2000, now: DAY1 }).state;
  assert.equal(state.xp, xpWithGoal);
  assert.equal(state.coins, coinsWithGoal);
});

test('undo refuses empty logs and logs from previous days', () => {
  let state = onboard();
  const empty = run(state, { type: 'UNDO_LAST', now: DAY1 });
  assert.equal(empty.state, state);
  assert.equal(empty.events[0].title, 'NOTHING TO UNDO');

  state = run(state, { type: 'ADD_WATER', amount: 250, now: DAY1 }).state;
  const old = run(state, { type: 'UNDO_LAST', now: DAY2 });
  assert.equal(old.state, state);
  assert.equal(old.events[0].title, 'PAST DAY SEALED');
});

test('invalid amounts are rejected without changing state', () => {
  const state = onboard();
  for (const amount of [0, -50, 5, 2001, NaN, 'abc']) {
    const result = run(state, { type: 'ADD_WATER', amount, now: DAY1 });
    assert.equal(result.state, state);
    assert.equal(result.events[0].title, 'INVALID SIP');
  }
});

test('daily quests progress, claim once, and award XP + coins', () => {
  let state = onboard();
  let quests = game.getDailyQuests(state, DAY1);
  assert.equal(quests.every((q) => !q.complete && !q.claimable), true);

  state = run(state, { type: 'ADD_WATER', amount: 500, now: DAY1 }).state;
  quests = game.getDailyQuests(state, DAY1);
  assert.equal(quests.find((q) => q.id === 'first').claimable, true);
  assert.equal(quests.find((q) => q.id === 'steady').label, '1 / 4');
  assert.equal(quests.find((q) => q.id === 'half').label, '50%');

  const claim = run(state, { type: 'CLAIM_QUEST', questId: 'first', now: DAY1 });
  state = claim.state;
  assert.equal(claim.events[0].title, 'QUEST CLEARED!');
  assert.equal(state.coins, 10 + 10); // first_drop badge + first quest
  assert.equal(state.xp, 50 + 20);

  const again = run(state, { type: 'CLAIM_QUEST', questId: 'first', now: DAY1 });
  assert.equal(again.state, state);
  assert.equal(again.events[0].title, 'ALREADY CLAIMED');

  const incomplete = run(state, { type: 'CLAIM_QUEST', questId: 'goal', now: DAY1 });
  assert.equal(incomplete.state, state);
  assert.equal(incomplete.events[0].title, 'QUEST IN PROGRESS');

  state = run(state, { type: 'ADD_WATER', amount: 500, now: DAY1 }).state;
  state = run(state, { type: 'ADD_WATER', amount: 500, now: DAY1 }).state;
  state = run(state, { type: 'ADD_WATER', amount: 500, now: DAY1 }).state;
  quests = game.getDailyQuests(state, DAY1);
  assert.equal(quests.find((q) => q.id === 'first').claimed, true);
  assert.equal(quests.filter((q) => !q.claimed).every((q) => q.claimable), true);
  assert.equal(quests.every((q) => q.complete), true);

  // New day resets quest progress.
  const nextDayQuests = game.getDailyQuests(state, DAY2);
  assert.equal(nextDayQuests.every((q) => !q.complete && !q.claimable && !q.claimed), true);
});

test('leveling uses increasing thresholds and emits level up events', () => {
  assert.equal(game.xpForLevel(1), 0);
  assert.equal(game.xpForLevel(2), 100);
  assert.equal(game.xpForLevel(3), 300);
  assert.equal(game.xpForLevel(4), 600);
  assert.equal(game.getLevelInfo(0).level, 1);
  assert.equal(game.getLevelInfo(99).level, 1);
  assert.equal(game.getLevelInfo(100).level, 2);
  assert.equal(game.getLevelInfo(299).level, 2);
  assert.equal(game.getLevelInfo(300).level, 3);
  assert.equal(game.getLevelInfo(300).title, 'Stream Strider');
  assert.equal(game.getLevelInfo(300).progress, 0);

  let state = onboard();
  const result = run(state, { type: 'ADD_WATER', amount: 1000, now: DAY1 });
  // 100 XP log + 10 XP first badge? badges give coins, not XP => exactly 100 XP => level 2.
  const levelUps = result.events.filter((event) => event.type === 'level_up');
  assert.equal(levelUps.length, 1);
  assert.equal(levelUps[0].level, 2);
  state = result.state;
  assert.equal(game.getLevelInfo(state.xp).level, 2);
});

test('streaks count consecutive met days, allow today in progress, and preserve best', () => {
  let state = onboard({ baseGoal: 1000 });
  // Day 1 & Day 2 met, Day 3 not started yet (morning)
  state = run(state, { type: 'ADD_WATER', amount: 1000, now: DAY1 }).state;
  state = run(state, { type: 'ADD_WATER', amount: 1000, now: DAY2 }).state;
  assert.deepEqual(game.getStreak(state, DAY2), { current: 2, best: 2 });
  assert.deepEqual(game.getStreak(state, DAY3), { current: 2, best: 2 });

  // Day 3 met extends the streak.
  state = run(state, { type: 'ADD_WATER', amount: 1000, now: DAY3 }).state;
  assert.deepEqual(game.getStreak(state, DAY3), { current: 3, best: 3 });

  // On day 4 the streak is still alive until the day ends.
  assert.deepEqual(game.getStreak(state, DAY4), { current: 3, best: 3 });
  // Missing day 4 breaks current streak by day 5, but best remains.
  const DAY5 = new Date(2026, 11, 14, 9, 0, 0);
  assert.deepEqual(game.getStreak(state, DAY5), { current: 0, best: 3 });
  assert.ok(state.achievements.streak_3);
});

test('goal changes update today without rewriting history', () => {
  let state = onboard({ baseGoal: 2000 });
  state = run(state, { type: 'ADD_WATER', amount: 500, now: DAY1 }).state;
  state = run(state, { type: 'ADD_WATER', amount: 500, now: DAY2 }).state;
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2000);
  assert.equal(game.getGoalForDay(state, '2026-12-11'), 2000);

  state = run(state, { type: 'UPDATE_PROFILE', now: DAY2, profile: { baseGoal: 1500 } }).state;
  assert.equal(state.profile.baseGoal, 1500);
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2000);
  assert.equal(game.getGoalForDay(state, '2026-12-11'), 1500);
  assert.equal(game.getGoalForDay(state, '2026-12-12'), 1500);
});

test('profile sanitization clamps goals, cup sizes, schedules, and names', () => {
  let state = onboard();
  state = run(state, {
    type: 'UPDATE_PROFILE',
    now: DAY1,
    profile: { name: '', baseGoal: 999999, cupSize: 999, wakeMinutes: 1500, bedMinutes: 1500 },
  }).state;
  assert.equal(state.profile.name, 'Hydro Hero');
  assert.equal(state.profile.baseGoal, 5000);
  assert.equal(state.profile.cupSize, 250);
  assert.ok(state.profile.bedMinutes > state.profile.wakeMinutes);
  assert.ok(state.profile.bedMinutes - state.profile.wakeMinutes >= 60);
  assert.ok(state.profile.wakeMinutes <= 23 * 60 + 30);

  state = run(state, {
    type: 'UPDATE_PROFILE',
    now: DAY1,
    profile: { name: 'A very long hero name indeed', baseGoal: 10, cupSize: 500, wakeMinutes: 480, bedMinutes: 1290 },
  }).state;
  assert.equal(state.profile.name.length, 16);
  assert.equal(state.profile.baseGoal, 1000);
  assert.equal(state.profile.cupSize, 500);
  assert.equal(state.profile.wakeMinutes, 480);
  assert.equal(state.profile.bedMinutes, 1290);
});

test('weather advice scales with heat and humidity and is capped', () => {
  assert.equal(game.recommendWeatherBonus(24, 90), 0);
  assert.equal(game.recommendWeatherBonus(25.9, 95), 0);
  assert.equal(game.recommendWeatherBonus(26, 40), 100);
  assert.equal(game.recommendWeatherBonus(30, 40), 300);
  assert.equal(game.recommendWeatherBonus(30, 75), 400);
  assert.equal(game.recommendWeatherBonus(42, 90), 750);
  assert.equal(game.recommendWeatherBonus('nope', 70), 0);
  assert.equal(game.getWeatherInfo(0).icon, 'sun');
  assert.equal(game.getWeatherInfo(63).icon, 'rain');
  assert.equal(game.getWeatherInfo(75).icon, 'snow');
  assert.equal(game.getWeatherInfo(96).icon, 'storm');
});

test('weather automatically adjusts the goal, updates on rescan, and is date-scoped', () => {
  let state = onboard({ baseGoal: 2000 });
  const missing = run(state, { type: 'APPLY_BONUS', kind: 'weather', now: DAY1 });
  assert.equal(missing.state, state);
  assert.equal(missing.events[0].title, 'FORECAST NEEDED');

  const synced = run(state, {
    type: 'SET_WEATHER',
    now: DAY1,
    weather: { tempC: 34, feelsLikeC: 36, humidity: 75, code: 0 },
  });
  state = synced.state;
  assert.equal(synced.events[0].title, 'FORECAST SYNCED');
  // 36C => ceil(12/2)*100=600 + 100 humidity => 700, applied automatically.
  assert.equal(game.getTodayWeather(state, DAY1).recommendedBonus, 700);
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2700);
  assert.deepEqual(game.getBonusesForDay(state, '2026-12-10'), { weather: 700, activity: 0, total: 700 });
  assert.equal(synced.events.some((e) => e.type === 'achievement'), true);
  assert.ok(state.achievements.weather_warrior);

  const again = run(state, { type: 'APPLY_BONUS', kind: 'weather', now: DAY1 });
  assert.equal(again.state, state);
  assert.equal(again.events[0].title, 'BOOST ALREADY ACTIVE');

  // Rescanning cooler weather removes the automatic heat boost.
  const cooled = run(state, {
    type: 'SET_WEATHER',
    now: DAY1,
    weather: { tempC: 22, feelsLikeC: 22, humidity: 50, code: 0 },
  });
  state = cooled.state;
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2000);
  assert.deepEqual(game.getBonusesForDay(state, '2026-12-10'), { weather: 0, activity: 0, total: 0 });

  // The next day the old forecast and goal boost no longer apply.
  assert.equal(game.getTodayWeather(state, DAY2), null);
  const stale = run(state, { type: 'APPLY_BONUS', kind: 'weather', now: DAY2 });
  assert.equal(stale.state, state);
  assert.equal(game.getGoalForDay(state, '2026-12-11'), 2000);
});

test('profile changes keep today’s accepted boost while base goal changes', () => {
  let state = onboard({ baseGoal: 2000 });
  state = run(state, { type: 'SET_WEATHER', now: DAY1, weather: { tempC: 31, feelsLikeC: 31, humidity: 50, code: 0 } }).state;
  state = run(state, { type: 'APPLY_BONUS', kind: 'weather', now: DAY1 }).state;
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2400);
  state = run(state, { type: 'UPDATE_PROFILE', now: DAY1, profile: { baseGoal: 2500 } }).state;
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2900);
});

test('activity advice, real steps, and automatic activity boost', () => {
  assert.equal(game.recommendActivityBonus(999), 0);
  assert.equal(game.recommendActivityBonus(1000), 100);
  assert.equal(game.recommendActivityBonus(3999), 300);
  assert.equal(game.recommendActivityBonus(5000), 500);
  assert.equal(game.recommendActivityBonus(12000), 500);

  let state = onboard();
  let result = run(state, { type: 'ADD_STEPS', delta: 4500, now: DAY1 });
  state = result.state;
  assert.equal(state.stepsByDay['2026-12-10'], 4500);
  // 4,500 steps => +400 ML applied automatically to today's goal.
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2400);
  assert.deepEqual(game.getBonusesForDay(state, '2026-12-10'), { weather: 0, activity: 400, total: 400 });
  assert.equal(result.events[0].title, 'GOAL BOOSTED!');
  assert.ok(state.achievements.trailblazer);

  result = run(state, { type: 'ADD_STEPS', delta: 500, now: DAY1 });
  state = result.state;
  assert.equal(state.stepsByDay['2026-12-10'], 5000);
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2500);
  assert.equal(result.events[0].title, 'GOAL BOOSTED!');

  // Adding steps without crossing a 1,000-step milestone keeps the goal unchanged.
  result = run(state, { type: 'ADD_STEPS', delta: 200, now: DAY1 });
  state = result.state;
  assert.equal(state.stepsByDay['2026-12-10'], 5200);
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2500);
  assert.equal(result.events.length, 0);

  const doubled = run(state, { type: 'APPLY_BONUS', kind: 'activity', now: DAY1 });
  assert.equal(doubled.state, state);

  result = run(state, { type: 'SET_STEPS', steps: 1200, now: DAY1 });
  state = result.state;
  assert.equal(state.stepsByDay['2026-12-10'], 1200);
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2100);
  assert.equal(game.getBonusesForDay(state, '2026-12-10').activity, 100);
  assert.equal(run(state, { type: 'SET_STEPS', steps: 1200, now: DAY1 }).state, state);
});

test('weather and activity bonuses combine and update the same daily goal', () => {
  let state = onboard({ baseGoal: 2000 });
  state = run(state, { type: 'ADD_STEPS', delta: 2500, now: DAY1 }).state;
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2200);
  state = run(state, {
    type: 'SET_WEATHER',
    now: DAY1,
    weather: { tempC: 30, feelsLikeC: 30, humidity: 75, code: 0 },
  }).state;
  // Activity +200 and heat/humidity +400 => base 2000 + 600.
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2600);
  assert.deepEqual(game.getBonusesForDay(state, '2026-12-10'), { weather: 400, activity: 200, total: 600 });
  assert.deepEqual(game.getRecommendedBonuses(state, DAY1), { weather: 400, activity: 200, total: 600 });

  // A cool forecast removes only the weather part while keeping the activity boost.
  state = run(state, {
    type: 'SET_WEATHER',
    now: DAY1,
    weather: { tempC: 20, feelsLikeC: 20, humidity: 50, code: 1 },
  }).state;
  assert.equal(game.getGoalForDay(state, '2026-12-10'), 2200);
  assert.deepEqual(game.getBonusesForDay(state, '2026-12-10'), { weather: 0, activity: 200, total: 200 });
});

test('shop purchases validate coins, auto-equip, unlock collector badge, and equip owned buddies', () => {
  let state = onboard();
  const broke = run(state, { type: 'BUY_BUDDY', buddyId: 'sprout', now: DAY1 });
  assert.equal(broke.state, state);
  assert.equal(broke.events[0].title, 'NOT ENOUGH COINS');
  assert.equal(run(state, { type: 'EQUIP_BUDDY', buddyId: 'sprout', now: DAY1 }).state, state);
  assert.equal(run(state, { type: 'BUY_BUDDY', buddyId: 'unknown', now: DAY1 }).state, state);

  // Give the hero enough coins by hitting the goal with four logs and clearing all quests.
  for (let i = 0; i < 4; i += 1) {
    state = run(state, { type: 'ADD_WATER', amount: 500, now: DAY1 }).state;
  }
  for (const id of ['first', 'steady', 'half', 'goal']) {
    state = run(state, { type: 'CLAIM_QUEST', questId: id, now: DAY1 }).state;
  }
  assert.ok(state.coins >= 120);

  const coinsBefore = state.coins;
  const bought = run(state, { type: 'BUY_BUDDY', buddyId: 'sprout', now: DAY1 });
  state = bought.state;
  assert.equal(state.coins, coinsBefore - 60);
  assert.equal(state.activeBuddy, 'sprout');
  assert.ok(state.ownedBuddies.includes('sprout'));
  assert.equal(bought.events[0].title, 'BUDDY UNLOCKED!');

  // Buy a third buddy to trigger the collector badge.
  state = { ...state, coins: 500 };
  const third = run(state, { type: 'BUY_BUDDY', buddyId: 'fizz', now: DAY1 });
  state = third.state;
  assert.ok(state.ownedBuddies.length >= 3);
  assert.ok(state.achievements.buddy_collector);
  assert.equal(third.events.some((e) => e.type === 'achievement'), true);

  const equipped = run(state, { type: 'EQUIP_BUDDY', buddyId: 'pip', now: DAY1 });
  state = equipped.state;
  assert.equal(state.activeBuddy, 'pip');
  assert.equal(equipped.events[0].title, 'BUDDY EQUIPPED');
  assert.equal(run(state, { type: 'EQUIP_BUDDY', buddyId: 'pip', now: DAY1 }).state, state);
});

test('achievements unlock once and survive normalization', () => {
  let state = onboard();
  for (let i = 0; i < 10; i += 1) {
    state = run(state, { type: 'ADD_WATER', amount: 250, now: DAY1 }).state;
  }
  assert.ok(state.achievements.steady_sipper);
  assert.ok(state.achievements.goal_getter);
  assert.ok(state.achievements.first_drop);
  const unlockedCount = Object.keys(state.achievements).length;
  const extra = run(state, { type: 'ADD_WATER', amount: 250, now: DAY1 });
  assert.equal(extra.events.filter((e) => e.type === 'achievement').length, 0);
  assert.equal(Object.keys(extra.state.achievements).length, unlockedCount);

  const normalized = game.normalizeState(JSON.parse(JSON.stringify(state)), DAY1);
  assert.deepEqual(normalized.achievements, state.achievements);
  assert.equal(normalized.logs.length, state.logs.length);
  assert.equal(normalized.coins, state.coins);
});

test('reminder times stay within the awake window and are deterministic', () => {
  const times = game.getReminderTimes(7 * 60, 22 * 60, 120);
  assert.deepEqual(
    times.map((t) => `${t.hour}:${String(t.minute).padStart(2, '0')}`),
    ['8:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'],
  );
  assert.equal(game.getReminderTimes(7 * 60, 22 * 60, 180).length, 5);
  assert.equal(game.getReminderTimes(7 * 60, 22 * 60, 240).length, 4);
  assert.equal(game.getReminderTimes(7 * 60, 22 * 60, 360).length, 3);
  // Very short windows are normalized to a 60 minute gap and still get one reminder.
  const tight = game.getReminderTimes(22 * 60, 22 * 60, 120);
  assert.equal(tight.length, 1);
  assert.equal(tight[0].minutes, 21 * 60 + 30);
  for (const t of times) {
    assert.ok(t.minutes >= 7 * 60 && t.minutes <= 22 * 60);
    assert.ok(t.hour >= 0 && t.hour <= 23);
    assert.ok(t.minute >= 0 && t.minute <= 59);
  }
  const message = game.getReminderMessage(0, 'Nova');
  assert.match(message.body, /Nova/);
  assert.equal(game.getReminderMessage(1).body.includes('{name}'), false);
});

test('formatting helpers are stable', () => {
  assert.equal(game.formatClock(0), '12:00 AM');
  assert.equal(game.formatClock(7 * 60 + 30), '7:30 AM');
  assert.equal(game.formatClock(12 * 60), '12:00 PM');
  assert.equal(game.formatClock(22 * 60 + 5), '10:05 PM');
  assert.equal(game.formatClock(22 * 60 + 5, true), '22:05');
  assert.equal(game.formatNumber(12500), '12,500');
  assert.equal(game.formatMlShort(1500), '1.50L');
  assert.equal(game.formatMlShort(2000), '2.0L');
  assert.equal(game.formatMlShort(250), '250ml');
  assert.equal(game.formatDateLong('2026-12-10'), 'THU DEC 10');
  assert.equal(game.addDaysToKey('2026-12-31', 1), '2027-01-01');
  assert.equal(game.addDaysToKey('2026-03-01', -1), '2026-02-28');
  assert.equal(game.toDayKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('week and overall stats aggregate logs correctly', () => {
  let state = onboard({ baseGoal: 1000 });
  state = run(state, { type: 'ADD_WATER', amount: 1000, now: DAY1 }).state;
  state = run(state, { type: 'ADD_WATER', amount: 500, now: DAY2 }).state;
  state = run(state, { type: 'ADD_WATER', amount: 1200, now: DAY4 }).state;

  const week = game.getWeekStats(state, DAY4, 7);
  assert.equal(week.length, 7);
  assert.equal(week[6].dayKey, '2026-12-13');
  assert.equal(week[6].isToday, true);
  assert.equal(week[6].total, 1200);
  assert.equal(week[6].met, true);
  assert.equal(week[5].total, 0);
  assert.equal(week[4].total, 500);
  assert.equal(week[3].total, 1000);

  const overall = game.getOverallStats(state, DAY4);
  assert.equal(overall.goalsHit, 2);
  assert.equal(overall.totalLogged, 2700);
  assert.equal(overall.totalLogs, 3);
  assert.equal(overall.weekTotal, 2700);
  assert.equal(overall.weekAverage, Math.round(2700 / 7));
  assert.equal(overall.streak.current, 1);
  assert.equal(overall.streak.best, 1);
});

test('normalizeState rejects junk and repairs partial saved data', () => {
  assert.equal(game.normalizeState(null), null);
  assert.equal(game.normalizeState({}), null);
  assert.equal(game.normalizeState({ onboarded: 'yes' }), null);

  const raw = {
    onboarded: true,
    profile: { name: 123, baseGoal: '2500', cupSize: 999, wakeMinutes: 'x', bedMinutes: 1200 },
    settings: { remindersEnabled: 1, reminderInterval: 9999, activitySync: 0 },
    logs: [
      { id: 'a', amount: 250, day: '2026-12-10', createdAt: DAY1.toISOString() },
      { id: 'a', amount: '500', day: '2026-12-10', createdAt: DAY1.toISOString() },
      { amount: 5, day: '2026-12-10' },
      { amount: 250, day: 'not-a-day' },
      null,
    ],
    goalsByDay: { '2026-12-10': 2500, bad: 100 },
    bonusesByDay: { '2026-12-10': { weather: 300, activity: -10 }, bad: {} },
    xp: -50,
    coins: '70',
    ownedBuddies: ['pip', 'sprout', 'sprout', 'ghost'],
    activeBuddy: 'ghost',
    achievements: { first_drop: '2026-12-10T10:00:00.000Z', bogus: 'x' },
    quests: { '2026-12-10': { claimed: ['first', 'first', 'bogus'] }, bad: {} },
    rewardedDays: { '2026-12-10': true },
    stepsByDay: { '2026-12-10': 4321, bad: 50 },
    weather: { day: '2026-12-10', tempC: '30', feelsLikeC: 33.4, humidity: 75, code: 0 },
  };
  const state = game.normalizeState(raw, DAY1);
  assert.equal(state.onboarded, true);
  assert.equal(state.profile.name, 'Hydro Hero');
  assert.equal(state.profile.baseGoal, 2500);
  assert.equal(state.profile.cupSize, 250);
  assert.equal(state.settings.reminderInterval, 120);
  assert.equal(state.settings.remindersEnabled, true);
  assert.equal(state.logs.length, 2);
  assert.notEqual(state.logs[0].id, state.logs[1].id);
  assert.equal(state.logs[0].xp, 25);
  assert.deepEqual(Object.keys(state.goalsByDay), ['2026-12-10']);
  assert.deepEqual(state.bonusesByDay['2026-12-10'], { weather: 300, activity: 0 });
  assert.equal(state.xp, 0);
  assert.equal(state.coins, 70);
  assert.deepEqual(state.ownedBuddies, ['pip', 'sprout']);
  assert.equal(state.activeBuddy, 'pip');
  assert.deepEqual(Object.keys(state.achievements), ['first_drop']);
  assert.deepEqual(state.quests['2026-12-10'].claimed, ['first']);
  assert.equal(state.stepsByDay['2026-12-10'], 4321);
  assert.equal(state.weather.tempC, 30);
  assert.equal(state.weather.feelsLikeC, 33.4);
  assert.equal(game.normalizeState(JSON.parse(JSON.stringify(state)), DAY1).onboarded, true);
});

test('reset clears all progress', () => {
  let state = onboard();
  state = run(state, { type: 'ADD_WATER', amount: 1500, now: DAY1 }).state;
  const reset = run(state, { type: 'RESET_ALL', now: DAY2 }).state;
  assert.equal(reset.onboarded, false);
  assert.equal(reset.logs.length, 0);
  assert.equal(reset.xp, 0);
  assert.equal(reset.coins, 0);
  assert.equal(reset.weather, null);
});

test('actions before onboarding are ignored', () => {
  const state = game.createInitialState(DAY1);
  for (const action of [
    { type: 'ADD_WATER', amount: 250, now: DAY1 },
    { type: 'CLAIM_QUEST', questId: 'first', now: DAY1 },
    { type: 'BUY_BUDDY', buddyId: 'pip', now: DAY1 },
    { type: 'UPDATE_PROFILE', profile: { baseGoal: 3000 }, now: DAY1 },
    { type: 'SET_WEATHER', weather: { tempC: 30, feelsLikeC: 30, humidity: 50, code: 0 }, now: DAY1 },
    { type: 'SET_STEPS', steps: 5000, now: DAY1 },
    { type: 'ADD_STEPS', delta: 5000, now: DAY1 },
  ]) {
    assert.equal(run(state, action).state, state);
  }
});

test('settings updates sanitize values and ignore no-op changes', () => {
  let state = onboard();
  state = run(state, {
    type: 'UPDATE_SETTINGS',
    now: DAY1,
    settings: { reminderInterval: 999, activitySync: true, remindersEnabled: true },
  }).state;
  assert.deepEqual(state.settings, { remindersEnabled: true, reminderInterval: 120, activitySync: true });
  assert.equal(
    run(state, { type: 'UPDATE_SETTINGS', now: DAY1, settings: { remindersEnabled: true } }).state,
    state,
  );
});
