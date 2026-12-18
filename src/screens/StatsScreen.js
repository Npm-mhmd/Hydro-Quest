import React from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../design/theme';
import {
  formatMlShort,
  formatNumber,
  formatTimeOfLog,
  recommendActivityBonus,
} from '../domain/game';
import { PixelIcon, WeatherIcon } from '../components/PixelSprite';
import { PixelButton, PixelCard, PixelProgressBar, SectionTitle } from '../components/PixelUI';

const CHART_HEIGHT = 92;

function StatTile({ label, value, sub, icon, color = 'cyan', tone = 'panel' }) {
  return (
    <PixelCard style={styles.tileCard} contentStyle={styles.tileFace} tone={tone}>
      <View style={styles.tileTop}>
        <PixelIcon name={icon} size={2} color={color} />
        <Text style={styles.tileLabel}>{label}</Text>
      </View>
      <Text style={styles.tileValue}>{value}</Text>
      {sub ? <Text style={styles.tileSub}>{sub}</Text> : null}
    </PixelCard>
  );
}

function WeekChart({ week }) {
  const maxScale = Math.max(1, ...week.map((day) => day.pct));
  return (
    <View style={styles.chart}>
      <View style={styles.chartPlot}>
        <View style={styles.goalLine} pointerEvents="none">
          <View style={styles.goalLineDash} />
          <View style={styles.goalLineTag}>
            <Text style={styles.goalLineText}>{formatMlShort(week[week.length - 1].goal)} GOAL</Text>
          </View>
        </View>
        {week.map((day) => {
          const ratio = Math.min(1, day.pct / maxScale);
          const barHeight = Math.max(5, Math.round(ratio * (CHART_HEIGHT - 6)));
          const barColor = day.isToday
            ? day.met
              ? COLORS.lime
              : COLORS.cyan
            : day.met
              ? COLORS.limeDark
              : day.total > 0
                ? COLORS.cyanDark
                : COLORS.panelLight;
          return (
            <View key={day.dayKey} style={styles.chartCol}>
              <View style={styles.barTrack}>
                <View style={[styles.bar, { height: barHeight, backgroundColor: barColor }]}>
                  <View style={styles.barShine} />
                </View>
              </View>
              <Text style={[styles.barAmount, day.isToday && { color: COLORS.cyan }]}>
                {day.total > 0 ? formatMlShort(day.total) : '–'}
              </Text>
              <View style={[styles.dayLabelBox, day.isToday && styles.dayLabelBoxToday]}>
                <Text style={[styles.dayLabel, day.isToday && { color: COLORS.ink }]}>{day.weekday.slice(0, 2)}</Text>
              </View>
            </View>
          );
        })}
      </View>
      <View style={styles.chartLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: COLORS.cyan }]} />
          <Text style={styles.legendText}>TODAY</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: COLORS.limeDark }]} />
          <Text style={styles.legendText}>GOAL MET</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: COLORS.cyanDark }]} />
          <Text style={styles.legendText}>LOGGED</Text>
        </View>
      </View>
    </View>
  );
}

export function StatsScreen({
  overallStats,
  todayStats,
  todayWeather,
  steps,
  activitySyncEnabled,
  activityStatus,
  activityBonus,
  activityBusy = false,
  onApplyActivity,
  onToggleActivitySync,
  onUndo,
  onScanWeather,
  weatherBusy,
}) {
  const { week, weekAverage, goalsHit, totalLogged, streak, stepsToday } = overallStats;
  const bonuses = todayStats.bonuses;
  const currentSteps = Math.max(0, steps || stepsToday || 0);
  const activityRecommended = recommendActivityBonus(currentSteps);
  const activityApplied = activityBonus || bonuses.activity || 0;
  const nextMilestone = (Math.floor(currentSteps / 1000) + 1) * 1000;
  const canApplyActivity = activityApplied === 0 && activityRecommended > 0;
  const isWeb = Platform.OS === 'web';
  const activityUnavailable = activityStatus === 'unavailable' || activityStatus === 'denied';
  const activityActive = activitySyncEnabled && activityStatus === 'active';

  let activityNote = 'Sync your step counter and turn movement into extra water goal.';
  if (isWeb) {
    activityNote = 'Step sync uses your phone’s pedometer and is available in the iOS and Android app.';
  } else if (activityStatus === 'denied') {
    activityNote = 'Motion permission is blocked. Allow it in system settings to sync steps.';
  } else if (activityStatus === 'unavailable') {
    activityNote = 'This device does not provide step counting.';
  } else if (activityActive) {
    activityNote = 'Step sync is live. 1,000 steps = +100 ML goal boost (max +500).';
  } else if (activitySyncEnabled) {
    activityNote = 'Connecting to your step counter…';
  }

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      testID="stats-screen"
    >
      <View style={styles.tileGrid}>
        <View style={styles.tileRow}>
          <StatTile
            label="STREAK"
            value={`${streak.current}D`}
            sub={`Best ${streak.best} days`}
            icon="flame"
            color="coral"
          />
          <View style={styles.tileGap} />
          <StatTile
            label="7-DAY AVG"
            value={formatMlShort(weekAverage)}
            sub="Per day"
            icon="stats"
            color="cyan"
          />
        </View>
        <View style={styles.tileRow}>
          <StatTile
            label="GOALS HIT"
            value={formatNumber(goalsHit)}
            sub="All time"
            icon="trophy"
            color="amber"
          />
          <View style={styles.tileGap} />
          <StatTile
            label="TOTAL WATER"
            value={formatMlShort(totalLogged)}
            sub={`${overallStats.totalLogs} sips logged`}
            icon="droplet"
            color="lime"
          />
        </View>
      </View>

      <SectionTitle title="LAST 7 DAYS" icon="stats" right={<Text style={styles.sectionHint}>ML / DAY</Text>} />
      <PixelCard style={styles.cardGap} contentStyle={styles.chartCard}>
        <WeekChart week={week} />
      </PixelCard>

      <SectionTitle
        title="TODAY'S SIPS"
        icon="cup"
        right={<Text style={styles.sectionHint}>{formatNumber(todayStats.total)} ML</Text>}
      />
      <PixelCard style={styles.cardGap} contentStyle={styles.logCard}>
        {todayStats.logs.length === 0 ? (
          <View style={styles.emptyLogs}>
            <PixelIcon name="droplet" size={3} color="dim" />
            <Text style={styles.emptyLogsText}>No sips logged yet today. Your first one is worth +20 XP!</Text>
          </View>
        ) : (
          todayStats.logs.slice(0, 10).map((log, index) => (
            <View key={log.id} style={[styles.logRow, index > 0 && styles.logRowBorder]}>
              <View style={styles.logDot} />
              <Text style={styles.logAmount}>{formatNumber(log.amount)} ML</Text>
              <Text style={styles.logTime}>{formatTimeOfLog(log.createdAt)}</Text>
              <Text style={styles.logXp}>+{log.xp} XP</Text>
              {index === 0 ? (
                <PixelButton
                  label="UNDO"
                  tone="dark"
                  size="sm"
                  compact
                  onPress={onUndo}
                  testID="stats-undo-last"
                  accessibilityLabel="Undo the latest sip"
                />
              ) : null}
            </View>
          ))
        )}
        {todayStats.logs.length > 10 ? (
          <Text style={styles.moreLogs}>+{todayStats.logs.length - 10} earlier sips</Text>
        ) : null}
      </PixelCard>

      <SectionTitle title="ACTIVITY BOOST" icon="bolt" />
      <PixelCard style={styles.cardGap} contentStyle={styles.activityCard} tone="soft">
        <View style={styles.activityTop}>
          <View style={styles.activityStepsBox}>
            <PixelIcon name="bolt" size={3} color="lime" style={{ marginBottom: 6 }} />
            <Text style={styles.activitySteps}>{formatNumber(currentSteps)}</Text>
            <Text style={styles.activityStepsLabel}>STEPS TODAY</Text>
          </View>
          <View style={styles.activityInfo}>
            {activityApplied > 0 ? (
              <View style={styles.bonusAppliedRow}>
                <PixelIcon name="check" size={2} color="lime" style={{ marginRight: 6 }} />
                <Text style={styles.bonusAppliedText}>+{activityApplied} ML BOOST ACTIVE</Text>
              </View>
            ) : activityRecommended > 0 ? (
              <Text style={styles.activityReward}>
                +{activityRecommended} ML boost unlocked!
              </Text>
            ) : (
              <Text style={styles.activityRewardMuted}>
                {formatNumber(nextMilestone - currentSteps)} steps to next +100 ML
              </Text>
            )}
            <Text style={styles.activityNote}>{activityNote}</Text>
          </View>
        </View>

        <PixelProgressBar
          progress={(currentSteps % 1000) / 1000}
          segments={10}
          color={COLORS.lime}
          height={8}
          style={{ marginTop: 12 }}
        />

        <View style={styles.activityActions}>
          {canApplyActivity ? (
            <PixelButton
              label={`ADD +${activityRecommended} ML`}
              tone="lime"
              size="sm"
              fullWidth
              disabled={activityBusy}
              onPress={onApplyActivity}
              style={styles.flex}
              testID="apply-activity"
            />
          ) : !activityActive && !isWeb ? (
            <PixelButton
              label={activitySyncEnabled ? 'CONNECTING…' : 'ENABLE STEP SYNC'}
              tone="dark"
              size="sm"
              fullWidth
              disabled={activityBusy || activitySyncEnabled || activityUnavailable}
              onPress={onToggleActivitySync}
              style={styles.flex}
              testID="stats-enable-activity"
            />
          ) : isWeb ? (
            <View style={styles.webNotice}>
              <PixelIcon name="lock" size={2} color="muted" style={{ marginRight: 7 }} />
              <Text style={styles.webNoticeText}>MOBILE APP FEATURE</Text>
            </View>
          ) : activityActive ? (
            <View style={styles.webNotice}>
              <View style={styles.liveDot} />
              <Text style={[styles.webNoticeText, { color: COLORS.lime }]}>TRACKING STEPS</Text>
            </View>
          ) : null}
        </View>
      </PixelCard>

      <SectionTitle title="WEATHER BOOST" icon="sun" />
      <PixelCard contentStyle={styles.weatherCard} tone="soft">
        {todayWeather ? (
          <>
            <View style={styles.weatherRow}>
              <View style={styles.weatherIconBox}>
                <WeatherIcon icon={todayWeather.info.icon} size={3} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.weatherTitle}>
                  {todayWeather.info.label.toUpperCase()} • {Math.round(todayWeather.tempC)}°C
                </Text>
                <Text style={styles.weatherSub}>
                  Feels {Math.round(todayWeather.feelsLikeC)}°C • {todayWeather.humidity}% humidity
                </Text>
              </View>
            </View>
            <View style={styles.weatherFoot}>
              <Text style={styles.weatherFootText}>
                {bonuses.weather > 0
                  ? `Boost applied: +${bonuses.weather} ML`
                  : todayWeather.recommendedBonus > 0
                    ? `Heat bonus available: +${todayWeather.recommendedBonus} ML`
                    : 'Conditions are mild today.'}
              </Text>
              <PixelButton
                label={weatherBusy ? '…' : 'RESCAN'}
                tone="dark"
                size="sm"
                compact
                disabled={weatherBusy}
                onPress={onScanWeather}
                testID="stats-rescan-weather"
              />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.weatherSub}>
              Scan local conditions to see if hot weather should raise today&apos;s water goal.
            </Text>
            <PixelButton
              label={weatherBusy ? 'SCANNING...' : 'CHECK WEATHER'}
              tone="dark"
              size="sm"
              fullWidth
              disabled={weatherBusy}
              onPress={onScanWeather}
              style={{ marginTop: 12 }}
              testID="stats-scan-weather"
            />
          </>
        )}
      </PixelCard>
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
    paddingBottom: 26,
  },
  tileGrid: {
    marginBottom: 8,
    gap: 8,
  },
  tileRow: {
    flexDirection: 'row',
  },
  tileGap: {
    width: 8,
  },
  tileCard: {
    flex: 1,
  },
  tileFace: {
    padding: 11,
    minHeight: 110,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  tileLabel: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.muted,
    letterSpacing: 0.3,
  },
  tileValue: {
    fontFamily: FONTS.press,
    fontSize: 17,
    lineHeight: 24,
    color: COLORS.ink,
    marginBottom: 3,
  },
  tileSub: {
    fontFamily: FONTS.body,
    fontSize: 17,
    lineHeight: 18,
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
  chartCard: {
    padding: 12,
    paddingBottom: 10,
  },
  chart: {
    width: '100%',
  },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 4,
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  goalLineDash: {
    flex: 1,
    height: 0,
    borderTopWidth: 2,
    borderTopColor: COLORS.amberDark,
    borderStyle: 'dashed',
  },
  goalLineTag: {
    position: 'absolute',
    right: 0,
    top: -9,
    backgroundColor: COLORS.panelDeep,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  goalLineText: {
    fontFamily: FONTS.press,
    fontSize: 5,
    lineHeight: 8,
    color: COLORS.amber,
  },
  chartPlot: {
    position: 'relative',
    paddingTop: 2,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
  },
  barTrack: {
    height: CHART_HEIGHT,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.panelLight,
  },
  bar: {
    width: '72%',
    borderWidth: 2,
    borderColor: COLORS.outline,
    borderBottomWidth: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  barShine: {
    position: 'absolute',
    top: 0,
    left: 2,
    width: 3,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  barAmount: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 16,
    color: COLORS.muted,
    marginTop: 5,
  },
  dayLabelBox: {
    marginTop: 3,
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dayLabelBoxToday: {
    borderColor: COLORS.cyan,
    backgroundColor: COLORS.panelDeep,
  },
  dayLabel: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 9,
    color: COLORS.muted,
  },
  chartLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: COLORS.panelLight,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendSwatch: {
    width: 9,
    height: 9,
    borderWidth: 1,
    borderColor: COLORS.outline,
  },
  legendText: {
    fontFamily: FONTS.press,
    fontSize: 5,
    lineHeight: 9,
    color: COLORS.muted,
  },
  logCard: {
    padding: 12,
  },
  emptyLogs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emptyLogsText: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 19,
    lineHeight: 20,
    color: COLORS.muted,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
  },
  logRowBorder: {
    borderTopWidth: 2,
    borderTopColor: COLORS.panelSoft,
  },
  logDot: {
    width: 8,
    height: 8,
    backgroundColor: COLORS.cyan,
    borderWidth: 2,
    borderColor: COLORS.outline,
    marginRight: 2,
  },
  logAmount: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    color: COLORS.ink,
    flex: 1,
  },
  logTime: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 20,
    color: COLORS.muted,
    marginRight: 4,
  },
  logXp: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.cyan,
    marginRight: 4,
  },
  moreLogs: {
    fontFamily: FONTS.body,
    fontSize: 17,
    lineHeight: 19,
    color: COLORS.dim,
    marginTop: 6,
    textAlign: 'center',
  },
  activityCard: {
    padding: 13,
  },
  activityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activityStepsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.panelDeep,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingVertical: 10,
    paddingHorizontal: 10,
    minWidth: 102,
  },
  activitySteps: {
    fontFamily: FONTS.press,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.lime,
  },
  activityStepsLabel: {
    fontFamily: FONTS.press,
    fontSize: 5,
    lineHeight: 9,
    color: COLORS.muted,
    marginTop: 4,
  },
  activityInfo: {
    flex: 1,
  },
  activityReward: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    color: COLORS.lime,
    marginBottom: 6,
  },
  activityRewardMuted: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.inkSoft,
    marginBottom: 6,
  },
  activityNote: {
    fontFamily: FONTS.body,
    fontSize: 17,
    lineHeight: 18,
    color: COLORS.muted,
  },
  activityActions: {
    marginTop: 12,
    flexDirection: 'row',
  },
  bonusAppliedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  bonusAppliedText: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.lime,
    flexShrink: 1,
  },
  webNotice: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.outline,
    backgroundColor: COLORS.panelDeep,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  webNoticeText: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.muted,
  },
  liveDot: {
    width: 8,
    height: 8,
    backgroundColor: COLORS.lime,
    marginRight: 7,
  },
  weatherCard: {
    padding: 13,
  },
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  weatherIconBox: {
    width: 42,
    height: 42,
    backgroundColor: COLORS.panelDeep,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherTitle: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    color: COLORS.ink,
    marginBottom: 3,
  },
  weatherSub: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 19,
    color: COLORS.muted,
  },
  weatherFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: COLORS.panelLight,
    borderStyle: 'dashed',
  },
  weatherFootText: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 19,
    color: COLORS.inkSoft,
  },
});
