import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS, FONTS } from '../design/theme';
import {
  CUP_SIZES,
  MAX_GOAL_ML,
  MIN_GOAL_ML,
  REMINDER_INTERVALS,
  formatClock,
  formatMlShort,
  formatNumber,
  getReminderTimes,
  recommendActivityBonus,
} from '../domain/game';
import { remindersMode } from '../services/notifications';
import { PixelIcon } from '../components/PixelSprite';
import {
  PixelButton,
  PixelCard,
  PixelDivider,
  PixelProgressBar,
  PixelStepper,
  PixelToggle,
  SectionTitle,
} from '../components/PixelUI';

const MIN_WAKE = 4 * 60;
const MAX_WAKE = 20 * 60;
const MIN_BED_START = 16 * 60;
const MAX_BED = 23 * 60 + 30;

const INTERVAL_LABELS = {
  120: '2H',
  180: '3H',
  240: '4H',
  360: '6H',
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function SettingRow({ label, desc, children, testID }) {
  return (
    <View style={styles.settingRow} testID={testID}>
      <View style={styles.settingCopy}>
        <Text style={styles.settingLabel}>{label}</Text>
        {desc ? <Text style={styles.settingDesc}>{desc}</Text> : null}
      </View>
      <View style={styles.settingControl}>{children}</View>
    </View>
  );
}

export function SettingsScreen({
  profile,
  settings,
  todayStats,
  stepsToday,
  activityStatus,
  remindersBusy = false,
  activityBusy = false,
  onUpdateProfile,
  onToggleReminders,
  onChangeReminderInterval,
  onTestNotification,
  onToggleActivity,
  onOpenReset,
}) {
  const [nameValue, setNameValue] = useState(profile.name);
  const [nameFocused, setNameFocused] = useState(false);
  const nameRef = useRef(profile.name);
  nameRef.current = profile.name;

  useEffect(() => {
    if (!nameFocused) setNameValue(profile.name);
  }, [profile.name, nameFocused]);

  const commitName = () => {
    setNameFocused(false);
    const cleaned = nameValue.trim().replace(/\s+/g, ' ').slice(0, 16);
    if (!cleaned) {
      setNameValue(profile.name);
      return;
    }
    if (cleaned !== profile.name) onUpdateProfile({ name: cleaned });
    setNameValue(cleaned);
  };

  const changeGoal = (delta) => {
    const next = clamp(profile.baseGoal + delta, MIN_GOAL_ML, MAX_GOAL_ML);
    if (next !== profile.baseGoal) onUpdateProfile({ baseGoal: next });
  };

  const changeWake = (delta) => {
    const upper = Math.min(MAX_WAKE, profile.bedMinutes - 60);
    const next = clamp(profile.wakeMinutes + delta, MIN_WAKE, Math.max(MIN_WAKE, upper));
    if (next !== profile.wakeMinutes) onUpdateProfile({ wakeMinutes: next });
  };

  const changeBed = (delta) => {
    const lower = Math.max(profile.wakeMinutes + 60, MIN_BED_START);
    const next = clamp(profile.bedMinutes + delta, lower, MAX_BED);
    if (next !== profile.bedMinutes) onUpdateProfile({ bedMinutes: next });
  };

  const reminderTimes = getReminderTimes(profile.wakeMinutes, profile.bedMinutes, settings.reminderInterval);
  const isWeb = Platform.OS === 'web';
  const remindersNote = isWeb
    ? "Browser reminders fire while this tab stays open. Native iOS and Android builds get scheduled notifications."
    : 'Daily notifications pop up on your lock screen and notification shade, inside your awake window.';

  const activitySupported = !isWeb;
  const activityNote = !activitySupported
    ? 'Step sync uses your phone’s pedometer and is available in the iOS and Android app.'
    : settings.activitySync && activityStatus === 'denied'
      ? 'Motion permission is blocked in system settings. Enable it there to sync steps.'
      : settings.activitySync && activityStatus === 'unavailable'
        ? 'This device does not provide step counting.'
        : `Steps auto-adjust your goal: 1,000 steps = +100 ML (max +500). ${formatNumber(stepsToday || 0)} steps today.`;
  const activityRecommended = recommendActivityBonus(stepsToday || 0);

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      testID="settings-screen"
    >
      <SectionTitle title="HERO PROFILE" icon="star" />
      <PixelCard style={styles.cardGap} contentStyle={styles.cardFace}>
        <Text style={styles.fieldLabel}>HERO NAME</Text>
        <TextInput
          testID="settings-name"
          value={nameValue}
          onChangeText={setNameValue}
          onFocus={() => setNameFocused(true)}
          onBlur={commitName}
          onSubmitEditing={commitName}
          placeholder="Hydro Hero"
          placeholderTextColor={COLORS.dim}
          maxLength={16}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          style={styles.input}
          accessibilityLabel="Hero name"
          selectionColor={COLORS.cyan}
        />

        <View style={styles.fieldBlock}>
          <View style={styles.fieldHeader}>
            <Text style={styles.fieldLabel}>BASE DAILY GOAL</Text>
            <Text style={styles.fieldHint}>{formatMlShort(profile.baseGoal)}</Text>
          </View>
          <PixelStepper
            value={`${formatNumber(profile.baseGoal)} ML`}
            onDecrease={() => changeGoal(-50)}
            onIncrease={() => changeGoal(50)}
            canDecrease={profile.baseGoal > MIN_GOAL_ML}
            canIncrease={profile.baseGoal < MAX_GOAL_ML}
            minusLabel="Decrease base daily goal"
            plusLabel="Increase base daily goal"
            testID="settings-goal"
          />
          <Text style={styles.helperText}>
            Today&apos;s goal: {formatNumber(todayStats.goal)} ML
            {todayStats.bonuses.total > 0
              ? ` (base ${formatNumber(profile.baseGoal)} + ${todayStats.bonuses.total} auto boost)`
              : ' (auto-adjusted for weather and steps)'}
          </Text>
        </View>

        <View style={styles.fieldBlock}>
          <Text style={styles.fieldLabel}>USUAL CUP SIZE (ML)</Text>
          <View style={styles.chipRow}>
            {CUP_SIZES.map((size) => (
              <PixelButton
                key={size}
                label={String(size)}
                tone={profile.cupSize === size ? 'cyan' : 'dark'}
                size="sm"
                compact
                fullWidth
                style={styles.flex}
                onPress={() => onUpdateProfile({ cupSize: size })}
                testID={`settings-cup-${size}`}
              />
            ))}
          </View>
        </View>
      </PixelCard>

      <SectionTitle title="REMINDERS" icon="clock" />
      <PixelCard style={styles.cardGap} contentStyle={styles.cardFace}>
        <SettingRow label="DAILY NUDGES" desc={remindersNote}>
          <PixelToggle
            value={settings.remindersEnabled}
            onToggle={() => onToggleReminders(!settings.remindersEnabled)}
            disabled={remindersBusy}
            accessibilityLabel="Toggle hydration reminders"
            testID="toggle-reminders"
          />
        </SettingRow>

        <PixelDivider />

        <Text style={styles.fieldLabel}>REMIND ME EVERY</Text>
        <View style={styles.chipRow}>
          {REMINDER_INTERVALS.map((interval) => (
            <PixelButton
              key={interval}
              label={INTERVAL_LABELS[interval] || `${interval / 60}H`}
              tone={settings.reminderInterval === interval ? 'cyan' : 'dark'}
              size="sm"
              compact
              fullWidth
              style={styles.flex}
              onPress={() => onChangeReminderInterval(interval)}
              testID={`interval-${interval}`}
            />
          ))}
        </View>

        <View style={styles.scheduleRow}>
          <View style={styles.flex}>
            <Text style={styles.scheduleLabel}>WAKE UP</Text>
            <PixelStepper
              value={formatClock(profile.wakeMinutes)}
              onDecrease={() => changeWake(-30)}
              onIncrease={() => changeWake(30)}
              canDecrease={profile.wakeMinutes > MIN_WAKE}
              canIncrease={profile.wakeMinutes + 30 <= Math.min(MAX_WAKE, profile.bedMinutes - 60)}
              minusLabel="Wake up 30 minutes earlier"
              plusLabel="Wake up 30 minutes later"
              testID="settings-wake"
            />
          </View>
        </View>
        <View style={styles.scheduleRow}>
          <View style={styles.flex}>
            <Text style={styles.scheduleLabel}>BEDTIME</Text>
            <PixelStepper
              value={formatClock(profile.bedMinutes)}
              onDecrease={() => changeBed(-30)}
              onIncrease={() => changeBed(30)}
              canDecrease={profile.bedMinutes - 30 >= Math.max(profile.wakeMinutes + 60, MIN_BED_START)}
              canIncrease={profile.bedMinutes < MAX_BED}
              minusLabel="Bedtime 30 minutes earlier"
              plusLabel="Bedtime 30 minutes later"
              testID="settings-bed"
            />
          </View>
        </View>

        <View style={styles.reminderPreview}>
          <PixelIcon name="clock" size={2} color="cyan" style={{ marginRight: 8 }} />
          <Text style={styles.reminderPreviewText}>
            {reminderTimes.length} reminders/day
            {reminderTimes.length > 0
              ? ` • ${formatClock(reminderTimes[0].minutes)} – ${formatClock(reminderTimes[reminderTimes.length - 1].minutes)}`
              : ''}
          </Text>
        </View>
        <PixelButton
          label="SEND TEST NOTIFICATION"
          tone="dark"
          size="sm"
          fullWidth
          disabled={remindersBusy}
          onPress={onTestNotification}
          style={{ marginTop: 12 }}
          testID="test-notification"
        />
        <Text style={styles.helperText}>
          Test it now: it pops up as a real phone notification on your lock screen / notification shade.
        </Text>
      </PixelCard>

      <SectionTitle title="STEP SYNC" icon="bolt" />
      <PixelCard style={styles.cardGap} contentStyle={styles.cardFace}>
        <SettingRow label="ACTIVITY TRACKING" desc={activityNote}>
          <PixelToggle
            value={settings.activitySync && activitySupported}
            onToggle={() => onToggleActivity(!settings.activitySync)}
            disabled={activityBusy || !activitySupported}
            accessibilityLabel="Toggle step sync"
            testID="toggle-activity"
          />
        </SettingRow>

        <View style={styles.activityPreview}>
          <View style={styles.flex}>
            <Text style={styles.fieldLabel}>TODAY&apos;S MOVEMENT</Text>
            <Text style={styles.activitySteps}>{formatNumber(stepsToday || 0)} STEPS</Text>
          </View>
          <View style={styles.activityBoostTag}>
            <Text style={styles.activityBoostText}>
              {activityRecommended > 0 ? `+${activityRecommended} ML AUTO` : '1K = +100 ML'}
            </Text>
          </View>
        </View>
        <PixelProgressBar
          progress={((stepsToday || 0) % 1000) / 1000}
          segments={10}
          color={COLORS.lime}
          height={8}
          style={{ marginTop: 9 }}
        />
        {isWeb ? (
          <View style={styles.webBadge}>
            <PixelIcon name="lock" size={2} color="muted" style={{ marginRight: 7 }} />
            <Text style={styles.webBadgeText}>STEP SYNC IS A NATIVE APP FEATURE</Text>
          </View>
        ) : null}
      </PixelCard>

      <SectionTitle title="DATA & ABOUT" icon="settings" />
      <PixelCard style={styles.cardGap} contentStyle={styles.cardFace} tone="deep">
        <Text style={styles.aboutTitle}>HYDRO QUEST v1.0</Text>
        <Text style={styles.aboutBody}>
          A tiny pixel hydration RPG. Your progress, logs, and buddies stay on this device. Weather uses your
          approximate location only when you tap scan, via Open-Meteo. No account, no ads, no tracking.
        </Text>
        <PixelButton
          label="RESET ALL PROGRESS"
          tone="coral"
          size="sm"
          fullWidth
          onPress={onOpenReset}
          style={{ marginTop: 14 }}
          testID="open-reset"
        />
      </PixelCard>

      <Text style={styles.footnote}>
        {remindersMode === 'scheduled'
          ? 'Reminders are scheduled locally and pop up as real phone notifications.'
          : 'Reminders run in this browser tab.'}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 28,
  },
  cardGap: {
    marginBottom: 16,
  },
  cardFace: {
    padding: 14,
  },
  fieldLabel: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.cyan,
    letterSpacing: 0.4,
  },
  fieldHint: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    color: COLORS.amber,
  },
  fieldBlock: {
    marginTop: 16,
  },
  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  input: {
    marginTop: 7,
    backgroundColor: COLORS.panelDeep,
    borderWidth: 3,
    borderColor: COLORS.outline,
    color: COLORS.ink,
    fontFamily: FONTS.body,
    fontSize: 24,
    lineHeight: 27,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 44,
  },
  helperText: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 20,
    color: COLORS.muted,
    marginTop: 9,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 9,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  settingCopy: {
    flex: 1,
  },
  settingLabel: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    color: COLORS.ink,
    marginBottom: 5,
  },
  settingDesc: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 19,
    color: COLORS.muted,
  },
  settingControl: {
    paddingTop: 1,
  },
  scheduleRow: {
    marginTop: 13,
  },
  scheduleLabel: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.inkSoft,
    marginBottom: 7,
  },
  reminderPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 11,
    borderTopWidth: 2,
    borderTopColor: COLORS.panelLight,
    borderStyle: 'dashed',
  },
  reminderPreviewText: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 20,
    color: COLORS.inkSoft,
  },
  activityPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: COLORS.panelLight,
    borderStyle: 'dashed',
  },
  activitySteps: {
    fontFamily: FONTS.press,
    fontSize: 11,
    lineHeight: 18,
    color: COLORS.lime,
    marginTop: 5,
  },
  activityBoostTag: {
    backgroundColor: COLORS.panelDeep,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  activityBoostText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.lime,
  },
  webBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 11,
  },
  webBadgeText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.muted,
    flexShrink: 1,
  },
  aboutTitle: {
    fontFamily: FONTS.press,
    fontSize: 9,
    lineHeight: 15,
    color: COLORS.ink,
    marginBottom: 8,
  },
  aboutBody: {
    fontFamily: FONTS.body,
    fontSize: 19,
    lineHeight: 21,
    color: COLORS.muted,
  },
  footnote: {
    fontFamily: FONTS.body,
    fontSize: 17,
    lineHeight: 19,
    color: COLORS.dim,
    textAlign: 'center',
    marginBottom: 6,
  },
});
