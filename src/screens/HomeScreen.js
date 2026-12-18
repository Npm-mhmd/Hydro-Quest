import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS, FONTS } from '../design/theme';
import { formatNumber, formatTimeOfLog } from '../domain/game';
import { BuddySprite, PixelIcon, WeatherIcon } from '../components/PixelSprite';
import {
  PixelButton,
  PixelCard,
  PixelModal,
  PixelProgressBar,
  SectionTitle,
} from '../components/PixelUI';

const SCENE_STARS = [
  { top: 14, left: '46%', size: 4, color: COLORS.amber },
  { top: 54, right: '11%', size: 5, color: COLORS.cyan },
  { top: 94, left: '9%', size: 3, color: COLORS.ink },
  { top: 136, right: '23%', size: 3, color: COLORS.lime },
  { top: 28, left: '61%', size: 3, color: COLORS.muted },
  { top: 112, left: '80%', size: 4, color: COLORS.purple },
  { top: 158, left: '16%', size: 4, color: COLORS.cyanDark },
  { top: 72, left: '37%', size: 3, color: COLORS.muted },
];

function buddyLine(stats, cupSize) {
  if (stats.goalMet) return 'GOAL CRUSHED! YOU ARE ON FIRE!';
  if (stats.logCount === 0) return 'I AM THIRSTY, HERO! FIRST SIP?';
  if (stats.remaining <= cupSize) return 'ONE MORE CUP AND WE WIN!';
  if (stats.pct >= 0.5) return 'OVER HALFWAY! KEEP IT FLOWING!';
  return `${formatNumber(stats.remaining)} ML TO GO. YOU GOT THIS!`;
}

export function HomeScreen({
  todayStats,
  todayWeather,
  rawWeather,
  activeBuddy,
  cupSize,
  claimableQuests,
  onAddWater,
  onUndo,
  onScanWeather,
  onApplyWeather,
  weatherBusy,
  onGoToQuests,
}) {
  const [customVisible, setCustomVisible] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const [customError, setCustomError] = useState('');

  const { total, goal, pct, pctRaw, remaining, goalMet, bonuses, logs, logCount } = todayStats;
  const lastLog = logs[0] || null;
  const weatherApplied = bonuses.weather;

  const openCustom = () => {
    setCustomValue('');
    setCustomError('');
    setCustomVisible(true);
  };

  const closeCustom = () => {
    setCustomVisible(false);
    setCustomError('');
  };

  const submitCustom = () => {
    const amount = Number(customValue);
    if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount < 10 || amount > 2000) {
      setCustomError('ENTER AN AMOUNT FROM 10 TO 2,000 ML.');
      return;
    }
    onAddWater(amount);
    closeCustom();
  };

  const canApplyWeather = Boolean(todayWeather) && todayWeather.recommendedBonus > 0 && weatherApplied === 0;

  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="home-screen"
      >
        <PixelCard style={styles.heroCard} contentStyle={styles.heroCardFace}>
          <View style={styles.scene}>
            {SCENE_STARS.map((star, index) => (
              <View
                key={index}
                pointerEvents="none"
                style={[
                  styles.sceneStar,
                  {
                    top: star.top,
                    left: star.left,
                    right: star.right,
                    width: star.size,
                    height: star.size,
                    backgroundColor: star.color,
                  },
                ]}
              />
            ))}
            <View style={styles.sceneTopRow}>
              <View style={styles.speechBubble}>
                <Text style={styles.speechText}>{buddyLine(todayStats, cupSize)}</Text>
              </View>
              <View style={styles.percentBadgeShadow}>
                <View style={styles.percentBadge}>
                  <Text style={styles.percentValue}>{Math.min(999, pctRaw)}%</Text>
                  <Text style={styles.percentLabel}>OF GOAL</Text>
                </View>
              </View>
            </View>
            <View style={styles.buddyStage}>
              <BuddySprite buddyId={activeBuddy} pixelSize={8} />
            </View>
            <View style={styles.platform}>
              <View style={styles.platformGrass} />
              <View style={styles.platformSoil} />
            </View>
          </View>

          <View style={styles.tankPanel}>
            <View style={styles.tankTop}>
              <View style={styles.flex}>
                <Text style={styles.tankKicker}>TODAY&apos;S TANK</Text>
                <View style={styles.tankNumberRow}>
                  <Text style={styles.tankNumber}>{formatNumber(total)}</Text>
                  <Text style={styles.tankGoal}> / {formatNumber(goal)} ML</Text>
                </View>
              </View>
              <View style={styles.tankBadges}>
                {bonuses.total > 0 ? (
                  <View style={[styles.miniBadge, { backgroundColor: COLORS.amber }]}>
                    <Text style={[styles.miniBadgeText, { color: COLORS.amberInk }]}>+{bonuses.total} BOOST</Text>
                  </View>
                ) : null}
                {goalMet ? (
                  <View style={[styles.miniBadge, { backgroundColor: COLORS.lime }]}>
                    <Text style={[styles.miniBadgeText, { color: COLORS.limeInk }]}>GOAL MET!</Text>
                  </View>
                ) : null}
              </View>
            </View>

            <PixelProgressBar
              progress={pct}
              segments={20}
              color={goalMet ? COLORS.lime : COLORS.cyan}
              trackColor={COLORS.panelDeep}
              height={14}
              style={{ marginTop: 11 }}
            />

            <View style={styles.tankFoot}>
              <Text style={[styles.tankFootText, goalMet && { color: COLORS.lime }]} numberOfLines={1}>
                {goalMet ? 'GOAL COMPLETE! +80 XP SECURED' : `${formatNumber(remaining)} ML REMAINING`}
              </Text>
              <Text style={styles.tankFootText}>{Math.min(100, Math.round(pct * 100))}%</Text>
            </View>
          </View>
        </PixelCard>

        <SectionTitle
          title="QUICK ADD"
          icon="droplet"
          right={<Text style={styles.sectionHint}>+1 XP PER 10 ML</Text>}
        />
        <PixelCard style={styles.cardGap} contentStyle={styles.quickCard}>
          <View style={styles.addRow}>
            <PixelButton
              label={`+${formatNumber(cupSize)} ML`}
              sublabel="1 CUP"
              tone="cyan"
              size="md"
              fullWidth
              style={styles.flex}
              onPress={() => onAddWater(cupSize)}
              accessibilityLabel={`Add ${formatNumber(cupSize)} milliliters, one cup`}
              testID="quick-add-cup"
            />
            <PixelButton
              label={`+${formatNumber(cupSize * 2)} ML`}
              sublabel="2 CUPS"
              tone="cyan"
              size="md"
              fullWidth
              style={styles.flex}
              onPress={() => onAddWater(cupSize * 2)}
              accessibilityLabel={`Add ${formatNumber(cupSize * 2)} milliliters, two cups`}
              testID="quick-add-double"
            />
          </View>
          <PixelButton
            label="CUSTOM AMOUNT"
            sublabel="ANY ML FROM 10 TO 2,000"
            tone="dark"
            size="sm"
            fullWidth
            onPress={openCustom}
            style={{ marginTop: 10 }}
            testID="quick-add-custom"
          />

          {lastLog ? (
            <View style={styles.lastSipRow}>
              <View style={styles.flex}>
                <Text style={styles.lastSipLabel}>LAST SIP</Text>
                <Text style={styles.lastSipValue}>
                  {formatNumber(lastLog.amount)} ML • {formatTimeOfLog(lastLog.createdAt)}
                </Text>
              </View>
              <PixelButton
                label="UNDO"
                tone="dark"
                size="sm"
                compact
                onPress={onUndo}
                accessibilityLabel="Undo the latest sip"
                testID="undo-last"
              />
            </View>
          ) : null}
        </PixelCard>

        {claimableQuests > 0 ? (
          <PixelCard tone="amber" style={styles.cardGap} contentStyle={styles.questBanner}>
            <PixelIcon name="star" size={3} color="amber" style={{ marginRight: 10 }} />
            <View style={styles.flex}>
              <Text style={styles.questBannerTitle}>
                {claimableQuests} QUEST{claimableQuests > 1 ? 'S' : ''} READY!
              </Text>
              <Text style={styles.questBannerBody}>Claim your XP and coins in Quests.</Text>
            </View>
            <PixelButton
              label="VIEW"
              tone="dark"
              size="sm"
              compact
              onPress={onGoToQuests}
              testID="go-quests"
            />
          </PixelCard>
        ) : null}

        <SectionTitle title="SMART GOAL BOOST" icon="sun" />
        <PixelCard style={{ marginBottom: 6 }} contentStyle={styles.weatherCard}>
          {todayWeather ? (
            <>
              <View style={styles.weatherTop}>
                <View style={styles.weatherIconBox}>
                  <WeatherIcon icon={todayWeather.info.icon} size={3} />
                </View>
                <View style={styles.weatherCopy}>
                  <Text style={styles.weatherTitle}>
                    {todayWeather.info.label.toUpperCase()} • {Math.round(todayWeather.tempC)}°C
                  </Text>
                  <Text style={styles.weatherSub}>
                    Feels like {Math.round(todayWeather.feelsLikeC)}°C • {todayWeather.humidity}% humidity
                  </Text>
                </View>
              </View>

              {weatherApplied > 0 ? (
                <View style={styles.weatherApplied}>
                  <PixelIcon name="check" size={2} color="lime" style={{ marginRight: 8 }} />
                  <Text style={styles.weatherAppliedText}>BOOST ACTIVE: +{weatherApplied} ML</Text>
                </View>
              ) : todayWeather.recommendedBonus > 0 ? (
                <Text style={styles.weatherAdvice}>
                  HOT OUT THERE! Add +{todayWeather.recommendedBonus} ML to match your sweat.
                </Text>
              ) : (
                <Text style={styles.weatherAdviceMild}>
                  Mild conditions. Your regular goal is perfect today.
                </Text>
              )}

              <View style={styles.weatherActions}>
                {canApplyWeather ? (
                  <PixelButton
                    label={`ADD +${todayWeather.recommendedBonus} ML`}
                    tone="amber"
                    size="sm"
                    fullWidth
                    onPress={onApplyWeather}
                    style={{ flex: 1.25 }}
                    testID="apply-weather"
                  />
                ) : null}
                <PixelButton
                  label={weatherBusy ? 'SCANNING...' : 'RESCAN'}
                  tone="dark"
                  size="sm"
                  fullWidth
                  disabled={weatherBusy}
                  onPress={onScanWeather}
                  style={{ flex: canApplyWeather ? 0.75 : 1 }}
                  testID="rescan-weather"
                />
              </View>
            </>
          ) : (
            <>
              <View style={styles.weatherTop}>
                <View style={styles.weatherIconBox}>
                  <WeatherIcon icon={rawWeather ? 'cloud' : 'sun'} size={3} />
                </View>
                <View style={styles.weatherCopy}>
                  <Text style={styles.weatherTitle}>
                    {rawWeather ? 'FORECAST EXPIRED' : 'WEATHER-AWARE GOAL'}
                  </Text>
                  <Text style={styles.weatherSub}>
                    {rawWeather
                      ? "Yesterday's forecast is stale. Scan again for today's conditions."
                      : 'Scan your local weather. Hot days unlock extra ML in your goal.'}
                  </Text>
                </View>
              </View>
              <PixelButton
                label={weatherBusy ? 'SCANNING...' : 'SCAN LOCAL WEATHER'}
                tone="cyan"
                size="sm"
                fullWidth
                disabled={weatherBusy}
                onPress={onScanWeather}
                style={{ marginTop: 12 }}
                testID="scan-weather"
              />
              <Text style={styles.weatherFootnote}>Forecast by Open-Meteo • no account needed</Text>
            </>
          )}
        </PixelCard>
      </ScrollView>

      <PixelModal visible={customVisible} onRequestClose={closeCustom}>
        <Text style={styles.modalKicker}>CUSTOM SIP</Text>
        <Text style={styles.modalTitle}>HOW MUCH DID YOU DRINK?</Text>
        <TextInput
          testID="custom-amount-input"
          value={customValue}
          onChangeText={(text) => {
            setCustomValue(text.replace(/[^0-9]/g, '').slice(0, 4));
            if (customError) setCustomError('');
          }}
          placeholder="250"
          placeholderTextColor={COLORS.dim}
          keyboardType="number-pad"
          returnKeyType="done"
          onSubmitEditing={submitCustom}
          maxLength={4}
          style={styles.customInput}
          accessibilityLabel="Custom amount in milliliters"
          selectionColor={COLORS.cyan}
        />
        {customError ? <Text style={styles.modalError}>{customError}</Text> : null}
        <View style={styles.presetRow}>
          {[100, 250, 500].map((value) => (
            <PixelButton
              key={value}
              label={`${value} ML`}
              tone={customValue === String(value) ? 'cyan' : 'dark'}
              size="sm"
              compact
              fullWidth
              style={styles.flex}
              onPress={() => {
                setCustomValue(String(value));
                setCustomError('');
              }}
              testID={`custom-preset-${value}`}
            />
          ))}
        </View>
        <View style={styles.modalButtons}>
          <PixelButton
            label="CANCEL"
            tone="dark"
            size="sm"
            fullWidth
            style={styles.flex}
            onPress={closeCustom}
            testID="custom-amount-cancel"
          />
          <PixelButton
            label="ADD SIP"
            tone="cyan"
            size="sm"
            fullWidth
            style={styles.flex}
            onPress={submitCustom}
            testID="custom-amount-submit"
          />
        </View>
      </PixelModal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 24,
  },
  heroCard: {
    marginBottom: 16,
  },
  heroCardFace: {
    padding: 0,
  },
  scene: {
    height: 260,
    backgroundColor: COLORS.sceneSky,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  sceneStar: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: COLORS.outline,
  },
  sceneTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  speechBubble: {
    flex: 1,
    backgroundColor: COLORS.ink,
    borderWidth: 3,
    borderColor: COLORS.outline,
    paddingHorizontal: 9,
    paddingVertical: 7,
    maxWidth: 222,
  },
  speechText: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.outline,
  },
  percentBadgeShadow: {
    backgroundColor: COLORS.outline,
    paddingRight: 3,
    paddingBottom: 3,
  },
  percentBadge: {
    backgroundColor: COLORS.amber,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 66,
  },
  percentValue: {
    fontFamily: FONTS.press,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.amberInk,
  },
  percentLabel: {
    fontFamily: FONTS.press,
    fontSize: 5,
    lineHeight: 9,
    color: COLORS.amberInk,
    marginTop: 2,
  },
  buddyStage: {
    marginBottom: 14,
  },
  platform: {
    width: 184,
    marginBottom: 16,
    borderWidth: 3,
    borderColor: COLORS.outline,
    backgroundColor: COLORS.outline,
  },
  platformGrass: {
    height: 10,
    backgroundColor: COLORS.sceneGrass,
  },
  platformSoil: {
    height: 9,
    backgroundColor: COLORS.sceneGround,
  },
  tankPanel: {
    padding: 14,
  },
  tankTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  tankKicker: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.cyan,
    letterSpacing: 0.4,
  },
  tankNumberRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 5,
    flexWrap: 'wrap',
  },
  tankNumber: {
    fontFamily: FONTS.press,
    fontSize: 19,
    lineHeight: 27,
    color: COLORS.ink,
  },
  tankGoal: {
    fontFamily: FONTS.body,
    fontSize: 21,
    lineHeight: 24,
    color: COLORS.muted,
  },
  tankBadges: {
    alignItems: 'flex-end',
    gap: 5,
  },
  miniBadge: {
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  miniBadgeText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 9,
  },
  tankFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  tankFootText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.muted,
  },
  sectionHint: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.dim,
  },
  cardGap: {
    marginBottom: 16,
  },
  quickCard: {
    padding: 12,
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
  },
  lastSipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 2,
    borderTopColor: COLORS.panelLight,
    borderStyle: 'dashed',
  },
  lastSipLabel: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.dim,
    marginBottom: 2,
  },
  lastSipValue: {
    fontFamily: FONTS.body,
    fontSize: 19,
    lineHeight: 21,
    color: COLORS.inkSoft,
  },
  questBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  questBannerTitle: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    color: COLORS.amber,
    marginBottom: 3,
  },
  questBannerBody: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 19,
    color: COLORS.inkSoft,
  },
  weatherCard: {
    padding: 14,
  },
  weatherTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  weatherIconBox: {
    width: 44,
    height: 44,
    backgroundColor: COLORS.panelDeep,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherCopy: {
    flex: 1,
  },
  weatherTitle: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    color: COLORS.ink,
    marginBottom: 4,
  },
  weatherSub: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 19,
    color: COLORS.muted,
  },
  weatherAdvice: {
    fontFamily: FONTS.body,
    fontSize: 20,
    lineHeight: 22,
    color: COLORS.amber,
    marginTop: 12,
  },
  weatherAdviceMild: {
    fontFamily: FONTS.body,
    fontSize: 20,
    lineHeight: 22,
    color: COLORS.inkSoft,
    marginTop: 12,
  },
  weatherApplied: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  weatherAppliedText: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    color: COLORS.lime,
  },
  weatherActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  weatherFootnote: {
    fontFamily: FONTS.body,
    fontSize: 16,
    lineHeight: 18,
    color: COLORS.dim,
    marginTop: 9,
  },
  modalKicker: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.cyan,
    marginBottom: 8,
  },
  modalTitle: {
    fontFamily: FONTS.press,
    fontSize: 12,
    lineHeight: 20,
    color: COLORS.ink,
  },
  customInput: {
    marginTop: 14,
    marginBottom: 4,
    backgroundColor: COLORS.panelDeep,
    borderWidth: 3,
    borderColor: COLORS.outline,
    color: COLORS.ink,
    fontFamily: FONTS.press,
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    minHeight: 58,
  },
  modalError: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.coral,
    marginTop: 8,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
});
