import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { PressStart2P_400Regular } from '@expo-google-fonts/press-start-2p';
import { VT323_400Regular } from '@expo-google-fonts/vt323';

import {
  getAchievements,
  getDailyQuests,
  getOverallStats,
  getStreak,
  getTodayStats,
  getTodayWeather,
  getLevelInfo,
  toDayKey,
} from './src/domain/game';
import { COLORS, FONTS } from './src/design/theme';
import { useGame } from './src/hooks/useGame';
import { useDayKey } from './src/hooks/useDayKey';
import { useStepTracking } from './src/hooks/useStepTracking';
import { fetchLocalWeather } from './src/services/weather';
import {
  cancelHydrationReminders,
  ensureNotificationPermission,
  remindersMode,
  sendTestHydrationNotification,
  syncHydrationReminders,
} from './src/services/notifications';
import { requestPedometerPermission } from './src/services/activity';
import { LoadingScreen } from './src/components/LoadingScreen';
import { AppHeader } from './src/components/AppHeader';
import { BottomNav } from './src/components/BottomNav';
import { Toast } from './src/components/Toast';
import { ConfirmModal, LevelUpModal } from './src/components/Modals';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { QuestsScreen } from './src/screens/QuestsScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { ShopScreen } from './src/screens/ShopScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    PressStart2P: PressStart2P_400Regular,
    VT323: VT323_400Regular,
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.bootWrap}>
        <LoadingScreen message="WARMING UP THE FONT FORGE..." />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AppShell />
    </SafeAreaProvider>
  );
}

function reminderKeyOf(profile, settings) {
  return `${settings.reminderInterval}|${profile.wakeMinutes}|${profile.bedMinutes}|${profile.name}`;
}

function AppShell() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWideWeb = Platform.OS === 'web' && width > 540;

  const { state, ready, storageWarning, dispatch, reset, dismissStorageWarning } = useGame();
  const dayKey = useDayKey();
  const stateRef = useRef(state);
  stateRef.current = state;
  const lastReminderSyncRef = useRef(null);

  const [activeTab, setActiveTab] = useState('home');
  const [toasts, setToasts] = useState([]);
  const [pendingLevelUp, setPendingLevelUp] = useState(null);
  const [weatherBusy, setWeatherBusy] = useState(false);
  const [remindersBusy, setRemindersBusy] = useState(false);
  const [activityBusy, setActivityBusy] = useState(false);
  const [resetVisible, setResetVisible] = useState(false);
  const toastIdRef = useRef(0);

  const pushToast = useCallback((toast) => {
    toastIdRef.current += 1;
    const id = `toast-${toastIdRef.current}`;
    setToasts((previous) => [...previous, { id, ...toast }]);
    return id;
  }, []);

  const handleEvents = useCallback(
    (events) => {
      if (!Array.isArray(events) || events.length === 0) return;
      const nextToasts = [];
      let levelUpEvent = null;
      for (const event of events) {
        if (!event) continue;
        if (event.type === 'level_up') {
          levelUpEvent = event;
          continue;
        }
        if (event.type === 'toast' || event.title) {
          nextToasts.push({
            type: event.type || 'toast',
            tone: event.tone || 'info',
            title: event.title || 'NOTICE',
            body: event.body || '',
          });
        }
      }
      if (nextToasts.length > 0) {
        setToasts((previous) => {
          const withIds = nextToasts.map((toast) => {
            toastIdRef.current += 1;
            return { ...toast, id: `toast-${toastIdRef.current}` };
          });
          return [...previous, ...withIds];
        });
      }
      if (levelUpEvent) setPendingLevelUp(levelUpEvent);
    },
    [],
  );

  const currentToastId = toasts.length > 0 ? toasts[0].id : null;
  useEffect(() => {
    if (!currentToastId) return undefined;
    const timer = setTimeout(() => {
      setToasts((previous) => previous.slice(1));
    }, 2400);
    return () => clearTimeout(timer);
  }, [currentToastId]);

  const dismissToast = useCallback(() => {
    setToasts((previous) => previous.slice(1));
  }, []);

  const onSetSteps = useCallback(
    (steps) => {
      handleEvents(dispatch({ type: 'SET_STEPS', steps, now: new Date() }));
    },
    [dispatch, handleEvents],
  );

  const onAddSteps = useCallback(
    (delta) => {
      handleEvents(dispatch({ type: 'ADD_STEPS', delta, now: new Date() }));
    },
    [dispatch, handleEvents],
  );

  const now = new Date();
  const todayKeyForSteps = state ? toDayKey(now) : dayKey;
  const persistedSteps = state ? state.stepsByDay[todayKeyForSteps] || 0 : 0;

  const stepTracking = useStepTracking({
    enabled: Boolean(state && state.onboarded && state.settings.activitySync),
    persistedSteps,
    dayKey,
    onSetSteps,
    onAddSteps,
  });

  const derived = useMemo(() => {
    if (!state) return null;
    const current = new Date();
    const todayStats = getTodayStats(state, current);
    const overallStats = getOverallStats(state, current);
    const quests = getDailyQuests(state, current);
    const achievements = getAchievements(state);
    const levelInfo = getLevelInfo(state.xp);
    const streak = getStreak(state, current);
    const todayWeather = getTodayWeather(state, current);
    const staleWeather = Boolean(state.weather && state.weather.day !== todayStats.todayKey);
    return {
      todayStats,
      overallStats,
      quests,
      achievements,
      levelInfo,
      streak,
      todayWeather,
      staleWeather,
      claimableCount: quests.filter((quest) => quest.claimable).length,
      stepsToday: state.stepsByDay[todayStats.todayKey] || 0,
    };
    // dayKey triggers rollover re-computation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, dayKey]);

  /* ----------------------------- Game actions ----------------------------- */

  const handleAddWater = useCallback(
    (amount) => {
      handleEvents(dispatch({ type: 'ADD_WATER', amount, now: new Date() }));
    },
    [dispatch, handleEvents],
  );

  const handleUndo = useCallback(() => {
    handleEvents(dispatch({ type: 'UNDO_LAST', now: new Date() }));
  }, [dispatch, handleEvents]);

  const handleClaimQuest = useCallback(
    (questId) => {
      handleEvents(dispatch({ type: 'CLAIM_QUEST', questId, now: new Date() }));
    },
    [dispatch, handleEvents],
  );

  const handleBuyBuddy = useCallback(
    (buddyId) => {
      handleEvents(dispatch({ type: 'BUY_BUDDY', buddyId, now: new Date() }));
    },
    [dispatch, handleEvents],
  );

  const handleEquipBuddy = useCallback(
    (buddyId) => {
      handleEvents(dispatch({ type: 'EQUIP_BUDDY', buddyId, now: new Date() }));
    },
    [dispatch, handleEvents],
  );

  const handleUpdateProfile = useCallback(
    (patch) => {
      dispatch({ type: 'UPDATE_PROFILE', profile: patch, now: new Date() });
    },
    [dispatch],
  );

  const handleUpdateSettings = useCallback(
    (patch) => {
      dispatch({ type: 'UPDATE_SETTINGS', settings: patch, now: new Date() });
    },
    [dispatch],
  );

  const handleCompleteOnboarding = useCallback(
    (profile) => {
      const events = dispatch({ type: 'COMPLETE_ONBOARDING', profile, now: new Date() });
      setActiveTab('home');
      handleEvents(events);
    },
    [dispatch, handleEvents],
  );

  const handleScanWeather = useCallback(async () => {
    if (weatherBusy) return;
    setWeatherBusy(true);
    try {
      const result = await fetchLocalWeather();
      if (result.ok) {
        const events = dispatch({ type: 'SET_WEATHER', weather: result.data, now: new Date() });
        handleEvents(events);
      } else {
        pushToast({
          type: 'toast',
          tone: 'error',
          title: result.code === 'permission' ? 'LOCATION NEEDED' : 'WEATHER SCAN FAILED',
          body: result.error || 'Could not check the weather right now.',
        });
      }
    } catch (error) {
      pushToast({
        type: 'toast',
        tone: 'error',
        title: 'WEATHER SCAN FAILED',
        body: 'Could not check the weather right now. Try again shortly.',
      });
    } finally {
      setWeatherBusy(false);
    }
  }, [weatherBusy, dispatch, handleEvents, pushToast]);

  /* ------------------------------- Reminders ------------------------------ */

  // Keeps scheduled reminders aligned with awake-window, name, or interval
  // changes made anywhere in Setup.
  useEffect(() => {
    if (!state || !state.onboarded || !state.settings.remindersEnabled) return undefined;
    const key = reminderKeyOf(state.profile, state.settings);
    if (lastReminderSyncRef.current === key) return undefined;
    lastReminderSyncRef.current = key;
    let cancelled = false;
    (async () => {
      const result = await syncHydrationReminders(state.settings, state.profile);
      if (cancelled) return;
      if (!result.granted || (result.scheduled === 0 && result.error)) {
        lastReminderSyncRef.current = null;
        dispatch({ type: 'UPDATE_SETTINGS', settings: { remindersEnabled: false }, now: new Date() });
        pushToast({
          type: 'toast',
          tone: 'error',
          title: 'REMINDERS PAUSED',
          body: result.error || 'Notification permission is no longer available.',
        });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state && state.onboarded,
    state && state.settings.remindersEnabled,
    state && state.settings.reminderInterval,
    state && state.profile.wakeMinutes,
    state && state.profile.bedMinutes,
    state && state.profile.name,
  ]);

  const handleToggleReminders = useCallback(
    async (nextEnabled) => {
      if (remindersBusy) return;
      setRemindersBusy(true);
      try {
        if (nextEnabled) {
          const permission = await ensureNotificationPermission();
          if (!permission.granted) {
            pushToast({
              type: 'toast',
              tone: 'error',
              title: 'REMINDERS NOT ENABLED',
              body: permission.message || 'Notification permission was not granted.',
            });
            return;
          }
          const snapshot = stateRef.current;
          if (!snapshot) return;
          const nextSettings = { ...snapshot.settings, remindersEnabled: true };
          const result = await syncHydrationReminders(nextSettings, snapshot.profile);
          if (!result.granted || result.scheduled === 0) {
            pushToast({
              type: 'toast',
              tone: 'error',
              title: 'REMINDERS NOT ENABLED',
              body: result.error || 'Could not schedule reminders on this device.',
            });
            return;
          }
          lastReminderSyncRef.current = reminderKeyOf(snapshot.profile, nextSettings);
          dispatch({ type: 'UPDATE_SETTINGS', settings: { remindersEnabled: true }, now: new Date() });
          pushToast({
            type: 'toast',
            tone: 'success',
            title: 'REMINDERS ON',
            body:
              remindersMode === 'scheduled'
                ? `${result.scheduled} phone notifications armed inside your awake window. They pop up on your lock screen.`
                : `${result.scheduled} reminders armed while this browser tab stays open.`,
          });
        } else {
          lastReminderSyncRef.current = null;
          dispatch({ type: 'UPDATE_SETTINGS', settings: { remindersEnabled: false }, now: new Date() });
          await cancelHydrationReminders();
          pushToast({
            type: 'toast',
            tone: 'info',
            title: 'REMINDERS OFF',
            body: 'Daily hydration nudges are paused.',
          });
        }
      } catch (error) {
        pushToast({
          type: 'toast',
          tone: 'error',
          title: 'REMINDER ERROR',
          body: 'Could not update reminders right now.',
        });
      } finally {
        setRemindersBusy(false);
      }
    },
    [remindersBusy, dispatch, pushToast],
  );

  const handleTestNotification = useCallback(async () => {
    if (remindersBusy) return;
    setRemindersBusy(true);
    try {
      const snapshot = stateRef.current;
      const result = await sendTestHydrationNotification(snapshot ? snapshot.profile : null);
      if (!result.ok) {
        pushToast({
          type: 'toast',
          tone: 'error',
          title: 'TEST NOTIFICATION FAILED',
          body: result.error || 'Could not send a test notification.',
        });
        return;
      }
      pushToast({
        type: 'toast',
        tone: 'success',
        title: 'TEST NOTIFICATION SENT',
        body: 'Check your lock screen / notification shade — it should pop up now.',
      });
    } catch (error) {
      pushToast({
        type: 'toast',
        tone: 'error',
        title: 'TEST NOTIFICATION FAILED',
        body: 'Could not send a test notification right now.',
      });
    } finally {
      setRemindersBusy(false);
    }
  }, [remindersBusy, pushToast]);

  const handleChangeReminderInterval = useCallback(
    async (interval) => {
      const snapshot = stateRef.current;
      if (!snapshot) return;
      if (!snapshot.settings.remindersEnabled) {
        dispatch({ type: 'UPDATE_SETTINGS', settings: { reminderInterval: interval }, now: new Date() });
        return;
      }
      const nextSettings = { ...snapshot.settings, reminderInterval: interval, remindersEnabled: true };
      const nextKey = reminderKeyOf(snapshot.profile, nextSettings);
      lastReminderSyncRef.current = nextKey;
      dispatch({ type: 'UPDATE_SETTINGS', settings: { reminderInterval: interval }, now: new Date() });
      const result = await syncHydrationReminders(nextSettings, snapshot.profile);
      if (!result.granted || result.scheduled === 0) {
        lastReminderSyncRef.current = null;
        dispatch({ type: 'UPDATE_SETTINGS', settings: { remindersEnabled: false }, now: new Date() });
        pushToast({
          type: 'toast',
          tone: 'error',
          title: 'REMINDERS PAUSED',
          body: result.error || 'Could not reschedule reminders. Enable them again to retry.',
        });
      } else {
        pushToast({
          type: 'toast',
          tone: 'info',
          title: 'REMINDERS UPDATED',
          body: `${result.scheduled} reminders per day at the new interval.`,
        });
      }
    },
    [dispatch, pushToast],
  );

  /* ------------------------------- Activity ------------------------------- */

  const handleToggleActivity = useCallback(
    async (nextEnabled) => {
      if (activityBusy) return;
      if (Platform.OS === 'web') {
        pushToast({
          type: 'toast',
          tone: 'info',
          title: 'NATIVE APP FEATURE',
          body: 'Step sync uses your phone’s pedometer in the iOS and Android app.',
        });
        return;
      }
      setActivityBusy(true);
      try {
        if (nextEnabled) {
          const permission = await requestPedometerPermission();
          if (!permission.granted) {
            pushToast({
              type: 'toast',
              tone: 'error',
              title: permission.reason === 'denied' ? 'MOTION PERMISSION BLOCKED' : 'STEPS UNAVAILABLE',
              body: permission.message || 'Step counting is not available on this device.',
            });
            return;
          }
          dispatch({ type: 'UPDATE_SETTINGS', settings: { activitySync: true }, now: new Date() });
          pushToast({
            type: 'toast',
            tone: 'success',
            title: 'STEP SYNC ON',
            body: 'Your phone pedometer now updates real steps and auto-adjusts today’s water goal (+100 ML per 1,000 steps).',
          });
        } else {
          dispatch({ type: 'UPDATE_SETTINGS', settings: { activitySync: false }, now: new Date() });
          pushToast({
            type: 'toast',
            tone: 'info',
            title: 'STEP SYNC OFF',
            body: 'Today’s counted steps are kept on your profile.',
          });
        }
      } catch (error) {
        pushToast({
          type: 'toast',
          tone: 'error',
          title: 'ACTIVITY ERROR',
          body: 'Could not update step sync right now.',
        });
      } finally {
        setActivityBusy(false);
      }
    },
    [activityBusy, dispatch, pushToast],
  );

  /* --------------------------------- Reset -------------------------------- */

  const handleConfirmReset = useCallback(async () => {
    setResetVisible(false);
    setPendingLevelUp(null);
    setToasts([]);
    setActiveTab('home');
    lastReminderSyncRef.current = null;
    try {
      await cancelHydrationReminders();
    } catch (error) {
      // Ignoring cleanup failure; reset continues.
    }
    await reset();
  }, [reset]);

  /* -------------------------------- Render -------------------------------- */

  if (!ready || !state || !derived) {
    return (
      <View style={styles.viewport}>
        <View
          style={[
            styles.shell,
            { paddingTop: insets.top },
            isWideWeb && styles.shellWide,
          ]}
        >
          <LoadingScreen />
        </View>
      </View>
    );
  }

  if (!state.onboarded) {
    return (
      <View style={styles.viewport}>
        <View
          style={[
            styles.shell,
            { paddingTop: insets.top },
            isWideWeb && styles.shellWide,
          ]}
        >
          <OnboardingScreen initialProfile={state.profile} onComplete={handleCompleteOnboarding} />
        </View>
      </View>
    );
  }

  const {
    todayStats,
    overallStats,
    quests,
    achievements,
    levelInfo,
    streak,
    todayWeather,
    staleWeather,
    claimableCount,
    stepsToday,
  } = derived;

  const activeToast = toasts[0] || null;
  const liveSteps = stepTracking.status === 'active' ? stepTracking.steps : stepsToday;

  let screen = null;
  if (activeTab === 'home') {
    screen = (
      <HomeScreen
        todayStats={todayStats}
        todayWeather={todayWeather}
        rawWeather={staleWeather}
        activeBuddy={state.activeBuddy}
        cupSize={state.profile.cupSize}
        claimableQuests={claimableCount}
        onAddWater={handleAddWater}
        onUndo={handleUndo}
        onScanWeather={handleScanWeather}
        weatherBusy={weatherBusy}
        onGoToQuests={() => setActiveTab('quests')}
      />
    );
  } else if (activeTab === 'quests') {
    screen = (
      <QuestsScreen
        quests={quests}
        achievements={achievements}
        claimableCount={claimableCount}
        onClaimQuest={handleClaimQuest}
      />
    );
  } else if (activeTab === 'stats') {
    screen = (
      <StatsScreen
        overallStats={overallStats}
        todayStats={todayStats}
        todayWeather={todayWeather}
        steps={liveSteps}
        activitySyncEnabled={state.settings.activitySync}
        activityStatus={stepTracking.status}
        activityBonus={todayStats.bonuses.activity}
        activityBusy={activityBusy}
        onToggleActivitySync={() => handleToggleActivity(true)}
        onUndo={handleUndo}
        onScanWeather={handleScanWeather}
        weatherBusy={weatherBusy}
      />
    );
  } else if (activeTab === 'shop') {
    screen = (
      <ShopScreen
        coins={state.coins}
        ownedBuddies={state.ownedBuddies}
        activeBuddy={state.activeBuddy}
        onBuy={handleBuyBuddy}
        onEquip={handleEquipBuddy}
      />
    );
  } else {
    screen = (
      <SettingsScreen
        profile={state.profile}
        settings={state.settings}
        todayStats={todayStats}
        stepsToday={liveSteps}
        activityStatus={stepTracking.status}
        remindersBusy={remindersBusy}
        activityBusy={activityBusy}
        onUpdateProfile={handleUpdateProfile}
        onToggleReminders={handleToggleReminders}
        onChangeReminderInterval={handleChangeReminderInterval}
        onTestNotification={handleTestNotification}
        onToggleActivity={handleToggleActivity}
        onOpenReset={() => setResetVisible(true)}
      />
    );
  }

  return (
    <View style={styles.viewport}>
      <View
        style={[
          styles.shell,
          { paddingTop: insets.top },
          isWideWeb && styles.shellWide,
        ]}
      >
        <AppHeader levelInfo={levelInfo} coins={state.coins} streak={streak} dayKey={todayStats.todayKey} />

        {storageWarning ? (
          <Pressable
            onPress={dismissStorageWarning}
            accessibilityRole="button"
            accessibilityLabel="Dismiss storage warning"
            style={styles.warningBanner}
          >
            <Text style={styles.warningText}>{storageWarning} Tap to dismiss.</Text>
          </Pressable>
        ) : null}

        <View style={styles.screenArea}>
          {screen}
          <Toast toast={activeToast} onDismiss={dismissToast} style={styles.toastTop} />
        </View>

        <BottomNav
          activeTab={activeTab}
          onChange={setActiveTab}
          questBadge={claimableCount}
          bottomInset={insets.bottom}
        />

        <LevelUpModal
          visible={Boolean(pendingLevelUp)}
          levelInfo={levelInfo}
          buddyId={state.activeBuddy}
          onClose={() => setPendingLevelUp(null)}
        />

        <ConfirmModal
          visible={resetVisible}
          title="RESET ADVENTURE?"
          body="This erases your water log, XP, coins, badges, buddies, and settings on this device. This cannot be undone."
          confirmLabel="ERASE ALL"
          cancelLabel="KEEP PLAYING"
          tone="coral"
          onCancel={() => setResetVisible(false)}
          onConfirm={handleConfirmReset}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bootWrap: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
  },
  viewport: {
    flex: 1,
    backgroundColor: COLORS.night,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    backgroundColor: COLORS.bgApp,
    overflow: 'hidden',
  },
  shellWide: {
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderColor: COLORS.outline,
  },
  screenArea: {
    flex: 1,
    minHeight: 0,
    position: 'relative',
  },
  toastTop: {
    top: 10,
  },
  warningBanner: {
    backgroundColor: COLORS.coralDark,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.outline,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  warningText: {
    fontFamily: FONTS.body,
    fontSize: 17,
    lineHeight: 18,
    color: COLORS.ink,
  },
});
