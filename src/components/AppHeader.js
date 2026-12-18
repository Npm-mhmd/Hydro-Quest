import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../design/theme';
import { formatDateLong, formatNumber } from '../domain/game';
import { PixelIcon } from './PixelSprite';
import { PixelProgressBar } from './PixelUI';

function HudChip({ icon, iconColor, value, label, tone = 'amber' }) {
  return (
    <View style={styles.chipShadow} accessibilityLabel={label}>
      <View style={styles.chipFace}>
        <PixelIcon name={icon} size={2} color={iconColor} />
        <Text style={[styles.chipText, { color: tone }]}>{value}</Text>
      </View>
    </View>
  );
}

export function AppHeader({ levelInfo, coins, streak, dayKey }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <View style={styles.brand}>
          <View style={styles.brandMark}>
            <PixelIcon name="droplet" size={2} color="ink" />
          </View>
          <View>
            <Text style={styles.brandTitle}>HYDRO QUEST</Text>
            <Text style={styles.dateText}>{formatDateLong(dayKey)}</Text>
          </View>
        </View>
        <View style={styles.chips}>
          <HudChip icon="coin" iconColor="amber" value={formatNumber(coins)} label={`${coins} coins`} tone={COLORS.amber} />
          <HudChip
            icon="flame"
            iconColor="coral"
            value={String(streak.current)}
            label={`${streak.current} day streak`}
            tone={COLORS.coral}
          />
        </View>
      </View>

      <View style={styles.levelRow}>
        <View style={styles.levelBadgeShadow}>
          <View style={styles.levelBadge}>
            <Text style={styles.levelWord}>LV</Text>
            <Text style={styles.levelNumber}>{levelInfo.level}</Text>
          </View>
        </View>
        <View style={styles.xpBlock}>
          <View style={styles.xpLabels}>
            <Text style={styles.rankTitle} numberOfLines={1}>
              {levelInfo.title.toUpperCase()}
            </Text>
            <Text style={styles.xpText}>
              {levelInfo.xpInto}/{levelInfo.xpNeeded} XP
            </Text>
          </View>
          <PixelProgressBar
            progress={levelInfo.progress}
            segments={14}
            color={COLORS.amber}
            trackColor={COLORS.panelDeep}
            height={8}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: COLORS.bgApp,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.outline,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  brandMark: {
    width: 32,
    height: 32,
    backgroundColor: COLORS.panelLight,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  brandTitle: {
    fontFamily: FONTS.press,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.ink,
  },
  dateText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 11,
    color: COLORS.cyan,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  chips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  chipShadow: {
    backgroundColor: COLORS.outline,
    paddingRight: 2,
    paddingBottom: 2,
  },
  chipFace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.panelDeep,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingHorizontal: 6,
    paddingVertical: 5,
    minHeight: 30,
  },
  chipText: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 12,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 9,
  },
  levelBadgeShadow: {
    backgroundColor: COLORS.outline,
    paddingRight: 3,
    paddingBottom: 3,
  },
  levelBadge: {
    backgroundColor: COLORS.amber,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingHorizontal: 7,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    minWidth: 59,
    justifyContent: 'center',
  },
  levelWord: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.amberInk,
  },
  levelNumber: {
    fontFamily: FONTS.press,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.amberInk,
  },
  xpBlock: {
    flex: 1,
  },
  xpLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
    gap: 6,
  },
  rankTitle: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 11,
    color: COLORS.ink,
    flexShrink: 1,
  },
  xpText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.muted,
  },
});
