import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { COLORS, FONTS } from '../design/theme';
import { CUP_SIZES, DEFAULT_PROFILE, formatClock, formatMlShort, formatNumber } from '../domain/game';
import { BuddySprite, PixelIcon } from '../components/PixelSprite';
import { PixelButton, PixelCard, PixelStepper } from '../components/PixelUI';

const GOAL_PRESETS = [1500, 2000, 2500, 3000];
const MIN_WAKE = 4 * 60;
const MAX_WAKE = 20 * 60;
const MIN_BED_START = 16 * 60;
const MAX_BED = 23 * 60 + 30;

const STAR_POSITIONS = [
  { top: 16, left: 22, size: 5, color: COLORS.cyan },
  { top: 38, left: 70, size: 4, color: COLORS.ink },
  { top: 14, right: 46, size: 4, color: COLORS.amber },
  { top: 62, right: 18, size: 6, color: COLORS.purple },
  { top: 82, left: 36, size: 3, color: COLORS.lime },
  { top: 28, right: 110, size: 3, color: COLORS.muted },
];

const FEATURES = [
  { icon: 'droplet', title: 'DAILY QUESTS', text: 'Sip, claim, repeat', color: 'cyan' },
  { icon: 'flame', title: 'STREAKS & XP', text: 'Level up your hero', color: 'coral' },
  { icon: 'star', title: 'PIXEL BUDDIES', text: 'Unlock with coins', color: 'amber' },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function OnboardingScreen({ initialProfile, onComplete }) {
  const startProfile = useMemo(
    () => ({ ...DEFAULT_PROFILE, ...(initialProfile || {}) }),
    [initialProfile],
  );
  const [step, setStep] = useState(0);
  const [name, setName] = useState(startProfile.name);
  const [baseGoal, setBaseGoal] = useState(startProfile.baseGoal);
  const [cupSize, setCupSize] = useState(startProfile.cupSize);
  const [wakeMinutes, setWakeMinutes] = useState(startProfile.wakeMinutes);
  const [bedMinutes, setBedMinutes] = useState(startProfile.bedMinutes);

  const changeWake = (delta) => {
    setWakeMinutes((previous) => {
      const upper = Math.min(MAX_WAKE, bedMinutes - 60);
      return clamp(previous + delta, MIN_WAKE, Math.max(MIN_WAKE, upper));
    });
  };

  const changeBed = (delta) => {
    setBedMinutes((previous) => {
      const lower = Math.max(wakeMinutes + 60, MIN_BED_START);
      return clamp(previous + delta, lower, MAX_BED);
    });
  };

  const finish = () => {
    const cleanName = name.trim().replace(/\s+/g, ' ').slice(0, 16) || 'Hydro Hero';
    onComplete({
      name: cleanName,
      baseGoal,
      cupSize,
      wakeMinutes,
      bedMinutes,
    });
  };

  if (step === 0) {
    return (
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.welcomeContent}
        showsVerticalScrollIndicator={false}
        testID="onboarding-welcome"
      >
        <View style={styles.stepBadge}>
          <View style={styles.stepDotActive} />
          <View style={styles.stepDot} />
          <Text style={styles.stepText}>STEP 1 / 2</Text>
        </View>

        <PixelCard style={styles.heroCard} contentStyle={styles.heroCardFace}>
          <View style={styles.heroScene}>
            {STAR_POSITIONS.map((star, index) => (
              <View
                key={index}
                style={[
                  styles.sceneStar,
                  { top: star.top, left: star.left, right: star.right, width: star.size, height: star.size, backgroundColor: star.color },
                ]}
              />
            ))}
            <View style={styles.heroSpeech}>
              <Text style={styles.heroSpeechText}>READY TO HYDRATE, HERO?</Text>
            </View>
            <View style={styles.heroBuddy}>
              <BuddySprite buddyId="pip" pixelSize={8} />
            </View>
            <View style={styles.platform}>
              <View style={styles.platformGrass} />
              <View style={styles.platformSoil} />
            </View>
          </View>
        </PixelCard>

        <Text style={styles.kicker}>A PIXEL HYDRATION RPG</Text>
        <Text style={styles.logo}>
          <Text style={{ color: COLORS.cyan }}>HYDRO</Text>
          {'\n'}
          <Text style={{ color: COLORS.ink }}>QUEST</Text>
        </Text>
        <Text style={styles.subtitle}>Drink water. Level up. Collect pixel buddies.</Text>

        <View style={styles.featureRow}>
          {FEATURES.map((feature) => (
            <View key={feature.title} style={styles.featureBox}>
              <PixelIcon name={feature.icon} size={3} color={feature.color} style={{ marginBottom: 7 }} />
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureText}>{feature.text}</Text>
            </View>
          ))}
        </View>

        <PixelButton
          label="START ADVENTURE"
          tone="cyan"
          size="lg"
          icon="star"
          iconColor="ink"
          fullWidth
          onPress={() => setStep(1)}
          testID="onboarding-start"
          style={{ marginTop: 20 }}
        />
        <Text style={styles.footnote}>No account needed. Progress stays on your device.</Text>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.setupContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        testID="onboarding-setup"
      >
        <View style={styles.setupTop}>
          <PixelButton
            label="BACK"
            tone="dark"
            size="sm"
            compact
            onPress={() => setStep(0)}
            testID="onboarding-back"
          />
          <View style={styles.stepBadge}>
            <View style={styles.stepDot} />
            <View style={styles.stepDotActive} />
            <Text style={styles.stepText}>STEP 2 / 2</Text>
          </View>
        </View>

        <Text style={styles.setupTitle}>SET UP YOUR HERO</Text>
        <Text style={styles.setupSub}>Choose a daily goal you can crush. You can tweak it later.</Text>

        <PixelCard style={styles.formCard} contentStyle={styles.formCardFace}>
          <Text style={styles.fieldLabel}>HERO NAME</Text>
          <TextInput
            testID="onboarding-name"
            value={name}
            onChangeText={setName}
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
              <Text style={styles.fieldLabel}>DAILY WATER GOAL</Text>
              <Text style={styles.fieldHint}>{formatMlShort(baseGoal)}</Text>
            </View>
            <View style={styles.presetRow}>
              {GOAL_PRESETS.map((preset) => (
                <PixelButton
                  key={preset}
                  label={`${(preset / 1000).toFixed(1)}L`}
                  tone={baseGoal === preset ? 'cyan' : 'dark'}
                  size="sm"
                  compact
                  onPress={() => setBaseGoal(preset)}
                  style={{ flex: 1 }}
                  fullWidth
                  testID={`onboarding-goal-${preset}`}
                />
              ))}
            </View>
            <View style={{ marginTop: 10 }}>
              <PixelStepper
                value={`${formatNumber(baseGoal)} ML`}
                onDecrease={() => setBaseGoal((value) => Math.max(1000, value - 250))}
                onIncrease={() => setBaseGoal((value) => Math.min(5000, value + 250))}
                canDecrease={baseGoal > 1000}
                canIncrease={baseGoal < 5000}
                minusLabel="Decrease daily goal"
                plusLabel="Increase daily goal"
                testID="onboarding-goal"
              />
            </View>
          </View>

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>USUAL CUP SIZE (ML)</Text>
            <View style={styles.presetRow}>
              {CUP_SIZES.map((size) => (
                <PixelButton
                  key={size}
                  label={String(size)}
                  tone={cupSize === size ? 'cyan' : 'dark'}
                  size="sm"
                  compact
                  onPress={() => setCupSize(size)}
                  style={{ flex: 1 }}
                  fullWidth
                  testID={`onboarding-cup-${size}`}
                />
              ))}
            </View>
          </View>
        </PixelCard>

        <PixelCard style={styles.formCard} contentStyle={styles.formCardFace}>
          <Text style={styles.fieldLabel}>DAILY RHYTHM</Text>
          <Text style={styles.fieldHelp}>We keep reminders inside your awake window.</Text>

          <View style={styles.scheduleBlock}>
            <Text style={styles.scheduleLabel}>WAKE UP</Text>
            <PixelStepper
              value={formatClock(wakeMinutes)}
              onDecrease={() => changeWake(-30)}
              onIncrease={() => changeWake(30)}
              canDecrease={wakeMinutes > MIN_WAKE}
              canIncrease={wakeMinutes + 30 <= Math.min(MAX_WAKE, bedMinutes - 60)}
              minusLabel="Wake up 30 minutes earlier"
              plusLabel="Wake up 30 minutes later"
              testID="onboarding-wake"
            />
          </View>
          <View style={styles.scheduleBlock}>
            <Text style={styles.scheduleLabel}>BEDTIME</Text>
            <PixelStepper
              value={formatClock(bedMinutes)}
              onDecrease={() => changeBed(-30)}
              onIncrease={() => changeBed(30)}
              canDecrease={bedMinutes - 30 >= Math.max(wakeMinutes + 60, MIN_BED_START)}
              canIncrease={bedMinutes < MAX_BED}
              minusLabel="Bedtime 30 minutes earlier"
              plusLabel="Bedtime 30 minutes later"
              testID="onboarding-bed"
            />
          </View>
        </PixelCard>

        <PixelButton
          label="BEGIN ADVENTURE"
          tone="lime"
          size="lg"
          icon="check"
          iconColor="ink"
          fullWidth
          onPress={finish}
          testID="onboarding-complete"
        />
        <Text style={styles.footnote}>Reminders, weather boosts, and step sync can be enabled in Setup.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
  },
  welcomeContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 26,
  },
  stepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    marginBottom: 14,
  },
  stepDot: {
    width: 8,
    height: 8,
    backgroundColor: COLORS.panelLight,
    borderWidth: 2,
    borderColor: COLORS.outline,
  },
  stepDotActive: {
    width: 8,
    height: 8,
    backgroundColor: COLORS.cyan,
    borderWidth: 2,
    borderColor: COLORS.outline,
  },
  stepText: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.muted,
    marginLeft: 4,
  },
  heroCard: {
    width: '100%',
    marginBottom: 16,
  },
  heroCardFace: {
    padding: 0,
  },
  heroScene: {
    height: 246,
    backgroundColor: COLORS.sceneSky,
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  sceneStar: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: COLORS.outline,
  },
  heroSpeech: {
    position: 'absolute',
    top: 18,
    left: 16,
    backgroundColor: COLORS.ink,
    borderWidth: 3,
    borderColor: COLORS.outline,
    paddingHorizontal: 10,
    paddingVertical: 7,
    maxWidth: '70%',
  },
  heroSpeechText: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.outline,
  },
  heroBuddy: {
    marginBottom: 16,
  },
  platform: {
    width: 178,
    marginBottom: 18,
    borderWidth: 3,
    borderColor: COLORS.outline,
    backgroundColor: COLORS.outline,
  },
  platformGrass: {
    height: 9,
    backgroundColor: COLORS.sceneGrass,
  },
  platformSoil: {
    height: 8,
    backgroundColor: COLORS.sceneGround,
  },
  kicker: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.cyan,
    letterSpacing: 1,
    marginBottom: 8,
    textAlign: 'center',
  },
  logo: {
    fontFamily: FONTS.press,
    fontSize: 31,
    lineHeight: 39,
    textAlign: 'center',
    marginBottom: 10,
    textShadowColor: COLORS.outline,
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 23,
    lineHeight: 25,
    color: COLORS.inkSoft,
    textAlign: 'center',
    marginBottom: 18,
  },
  featureRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  featureBox: {
    flex: 1,
    backgroundColor: COLORS.panel,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingVertical: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
  },
  featureTitle: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.ink,
    textAlign: 'center',
    marginBottom: 4,
  },
  featureText: {
    fontFamily: FONTS.body,
    fontSize: 16,
    lineHeight: 16,
    color: COLORS.muted,
    textAlign: 'center',
  },
  footnote: {
    fontFamily: FONTS.body,
    fontSize: 17,
    lineHeight: 19,
    color: COLORS.dim,
    textAlign: 'center',
    marginTop: 12,
  },
  setupContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 30,
  },
  setupTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  setupTitle: {
    fontFamily: FONTS.press,
    fontSize: 16,
    lineHeight: 25,
    color: COLORS.ink,
    marginBottom: 8,
  },
  setupSub: {
    fontFamily: FONTS.body,
    fontSize: 21,
    lineHeight: 23,
    color: COLORS.muted,
    marginBottom: 16,
  },
  formCard: {
    marginBottom: 14,
  },
  formCardFace: {
    padding: 14,
  },
  fieldLabel: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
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
  fieldHelp: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 20,
    color: COLORS.muted,
    marginTop: 5,
  },
  input: {
    marginTop: 7,
    backgroundColor: COLORS.panelDeep,
    borderWidth: 3,
    borderColor: COLORS.outline,
    color: COLORS.ink,
    fontFamily: FONTS.body,
    fontSize: 25,
    lineHeight: 28,
    paddingHorizontal: 10,
    paddingVertical: 7,
    minHeight: 46,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
  },
  scheduleBlock: {
    marginTop: 12,
  },
  scheduleLabel: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.inkSoft,
    marginBottom: 7,
  },
});
