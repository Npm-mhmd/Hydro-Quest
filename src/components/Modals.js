import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../design/theme';
import { BuddySprite } from './PixelSprite';
import { PixelButton, PixelModal } from './PixelUI';

const CONFETTI = [
  { top: '7%', left: '8%', color: COLORS.cyan, size: 10 },
  { top: '16%', left: '78%', color: COLORS.lime, size: 8 },
  { top: '28%', left: '88%', color: COLORS.amber, size: 12 },
  { top: '6%', left: '52%', color: COLORS.coral, size: 8 },
  { top: '42%', left: '4%', color: COLORS.purple, size: 10 },
  { top: '66%', left: '91%', color: COLORS.cyan, size: 9 },
  { top: '82%', left: '10%', color: COLORS.amber, size: 8 },
  { top: '88%', left: '80%', color: COLORS.lime, size: 11 },
  { top: '48%', left: '62%', color: COLORS.pink, size: 7 },
];

export function LevelUpModal({ visible, levelInfo, buddyId, onClose }) {
  if (!visible || !levelInfo) return null;
  return (
    <PixelModal visible={visible} onRequestClose={onClose} dismissable={false}>
      <View style={styles.levelWrap}>
        {CONFETTI.map((piece, index) => (
          <View
            key={index}
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: piece.top,
              left: piece.left,
              width: piece.size,
              height: piece.size,
              backgroundColor: piece.color,
              borderWidth: 1,
              borderColor: COLORS.outline,
            }}
          />
        ))}
        <Text style={styles.levelKicker}>RANK UP!</Text>
        <Text style={styles.levelTitle}>LEVEL {levelInfo.level}</Text>
        <View style={styles.buddyPlatform}>
          <BuddySprite buddyId={buddyId} pixelSize={7} />
        </View>
        <View style={styles.levelRule} />
        <Text style={styles.rankName}>{levelInfo.title.toUpperCase()}</Text>
        <Text style={styles.levelBody}>
          Your hydration discipline is paying off. New rank unlocked — keep sipping to climb higher!
        </Text>
        <PixelButton
          label="ONWARD!"
          tone="lime"
          size="md"
          fullWidth
          onPress={onClose}
          testID="levelup-close"
          style={{ marginTop: 16 }}
        />
      </View>
    </PixelModal>
  );
}

export function ConfirmModal({
  visible,
  title,
  body,
  confirmLabel = 'CONFIRM',
  cancelLabel = 'CANCEL',
  onConfirm,
  onCancel,
  tone = 'coral',
}) {
  return (
    <PixelModal visible={visible} onRequestClose={onCancel}>
      <Text style={styles.confirmTitle}>{title}</Text>
      <Text style={styles.confirmBody}>{body}</Text>
      <View style={styles.confirmButtons}>
        <PixelButton label={cancelLabel} tone="dark" size="sm" onPress={onCancel} style={{ flex: 1 }} fullWidth testID="confirm-cancel" />
        <PixelButton label={confirmLabel} tone={tone} size="sm" onPress={onConfirm} style={{ flex: 1 }} fullWidth testID="confirm-ok" />
      </View>
    </PixelModal>
  );
}

const styles = StyleSheet.create({
  levelWrap: {
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  levelKicker: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 14,
    color: COLORS.amber,
    letterSpacing: 2,
    marginBottom: 8,
  },
  levelTitle: {
    fontFamily: FONTS.press,
    fontSize: 22,
    lineHeight: 32,
    color: COLORS.ink,
    textAlign: 'center',
    marginBottom: 14,
  },
  buddyPlatform: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: COLORS.panelLight,
    borderWidth: 3,
    borderColor: COLORS.outline,
    marginBottom: 14,
  },
  levelRule: {
    width: 44,
    height: 4,
    backgroundColor: COLORS.cyan,
    marginBottom: 12,
  },
  rankName: {
    fontFamily: FONTS.press,
    fontSize: 11,
    lineHeight: 18,
    color: COLORS.cyan,
    textAlign: 'center',
    marginBottom: 10,
  },
  levelBody: {
    fontFamily: FONTS.body,
    fontSize: 20,
    lineHeight: 22,
    color: COLORS.inkSoft,
    textAlign: 'center',
  },
  confirmTitle: {
    fontFamily: FONTS.press,
    fontSize: 12,
    lineHeight: 20,
    color: COLORS.ink,
    marginBottom: 12,
  },
  confirmBody: {
    fontFamily: FONTS.body,
    fontSize: 21,
    lineHeight: 23,
    color: COLORS.inkSoft,
    marginBottom: 18,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
  },
});
