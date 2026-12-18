import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../design/theme';
import { PixelIcon } from './PixelSprite';

const TONE_STYLES = {
  success: { accent: COLORS.cyan, icon: 'droplet', iconColor: 'ink' },
  gold: { accent: COLORS.amber, icon: 'star', iconColor: 'ink' },
  amber: { accent: COLORS.amber, icon: 'sun', iconColor: 'ink' },
  info: { accent: COLORS.purple, icon: 'clock', iconColor: 'ink' },
  error: { accent: COLORS.coral, icon: 'lock', iconColor: 'ink' },
};

function iconForEvent(event, fallback) {
  switch (event.type) {
    case 'goal_complete':
      return 'trophy';
    case 'quest':
      return 'quests';
    case 'achievement':
      return 'star';
    case 'shop':
      return 'shop';
    case 'equip':
      return 'star';
    case 'bonus':
      return event.tone === 'amber' ? 'sun' : 'bolt';
    case 'weather':
      return 'cloud';
    case 'undo':
      return 'clock';
    case 'achievement_unlock':
      return 'trophy';
    default:
      return fallback;
  }
}

export function Toast({ toast, onDismiss, style }) {
  if (!toast) return null;
  const tone = TONE_STYLES[toast.tone] || TONE_STYLES.info;
  const iconName = iconForEvent(toast, tone.icon);
  const iconPaletteColor = iconName === 'sun' || iconName === 'coin' ? 'amber' : tone.iconColor === 'ink' ? 'ink' : tone.iconColor;

  return (
    <Pressable
      onPress={onDismiss}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.wrap, style]}
    >
      <View style={styles.shadow}>
        <View style={styles.face}>
          <View style={[styles.accentBar, { backgroundColor: tone.accent }]} />
          <View style={[styles.iconBox, { backgroundColor: tone.accent }]}>
            <PixelIcon name={iconName === 'sun' ? 'sun' : iconName} size={3} color={iconName === 'sun' ? 'sun' : iconPaletteColor} />
          </View>
          <View style={styles.textWrap}>
            <Text style={[styles.title, { color: tone.accent }]} numberOfLines={1}>
              {toast.title}
            </Text>
            <Text style={styles.body} numberOfLines={2}>
              {toast.body}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 50,
    elevation: 8,
  },
  shadow: {
    backgroundColor: COLORS.outline,
    paddingRight: 4,
    paddingBottom: 4,
  },
  face: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.panelDeep,
    borderWidth: 3,
    borderColor: COLORS.outline,
    paddingVertical: 9,
    paddingHorizontal: 10,
    paddingLeft: 16,
    position: 'relative',
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    marginBottom: 3,
  },
  body: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 19,
    color: COLORS.inkSoft,
  },
});
