import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, ICON_PALETTE, TYPE } from '../design/theme';
import { PixelIcon } from './PixelSprite';

export const BUTTON_TONES = {
  cyan: { bg: COLORS.cyan, highlight: COLORS.cyanLight, shadow: COLORS.cyanDark, text: '#062033' },
  lime: { bg: COLORS.lime, highlight: '#E2FFAD', shadow: COLORS.limeDark, text: COLORS.limeInk },
  amber: { bg: COLORS.amber, highlight: '#FFE7A3', shadow: COLORS.amberDark, text: COLORS.amberInk },
  coral: { bg: COLORS.coral, highlight: '#FFB3BC', shadow: COLORS.coralDark, text: COLORS.coralInk },
  purple: { bg: COLORS.purple, highlight: '#D8C9FF', shadow: COLORS.purpleDark, text: '#160B38' },
  dark: { bg: COLORS.panelLight, highlight: '#345489', shadow: COLORS.outline, text: COLORS.ink },
};

export const CARD_TONES = {
  panel: COLORS.panel,
  soft: COLORS.panelSoft,
  light: COLORS.panelLight,
  deep: COLORS.panelDeep,
  cyan: COLORS.cyanDeep,
  lime: '#24462B',
  amber: '#4A3618',
  purple: '#33265F',
  coral: '#4C1F2D',
};

export function PixelCard({ children, style, contentStyle, tone = 'panel', shadow = true, testID }) {
  const background = CARD_TONES[tone] || CARD_TONES.panel;
  return (
    <View testID={testID} style={[shadow && styles.hardShadow, style]}>
      <View style={[styles.cardFace, { backgroundColor: background }, contentStyle]}>{children}</View>
    </View>
  );
}

export function PixelButton({
  label,
  sublabel,
  onPress,
  tone = 'cyan',
  icon,
  iconColor = 'ink',
  disabled = false,
  style,
  size = 'md',
  fullWidth = false,
  accessibilityLabel,
  testID,
  compact = false,
}) {
  const colors = BUTTON_TONES[tone] || BUTTON_TONES.cyan;
  const sizeStyle = BUTTON_SIZES[size] || BUTTON_SIZES.md;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[fullWidth && styles.fullWidth, style]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.buttonShadow,
            disabled && styles.disabled,
            pressed && !disabled && styles.buttonPressed,
          ]}
        >
          <View
            style={[
              styles.buttonFace,
              {
                backgroundColor: colors.bg,
                borderTopColor: colors.highlight,
                borderLeftColor: colors.highlight,
                borderRightColor: colors.shadow,
                borderBottomColor: colors.shadow,
              },
              compact ? styles.buttonCompact : sizeStyle.button,
            ]}
          >
            {icon ? (
              <PixelIcon
                name={icon}
                size={compact ? 2 : 3}
                palette={iconColor === 'ink' ? ICON_PALETTE.ink : ICON_PALETTE[iconColor]}
                style={styles.buttonIcon}
              />
            ) : null}
            <View style={styles.buttonTextWrap}>
              <Text
                numberOfLines={1}
                style={[
                  styles.buttonLabel,
                  { color: colors.text, fontSize: compact ? 8 : sizeStyle.fontSize },
                ]}
              >
                {label}
              </Text>
              {sublabel ? (
                <Text style={[styles.buttonSublabel, { color: colors.text }]} numberOfLines={1}>
                  {sublabel}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const BUTTON_SIZES = {
  sm: { button: { paddingVertical: 8, paddingHorizontal: 10 }, fontSize: 8 },
  md: { button: { paddingVertical: 12, paddingHorizontal: 14 }, fontSize: 9 },
  lg: { button: { paddingVertical: 15, paddingHorizontal: 18 }, fontSize: 11 },
};

export function PixelProgressBar({
  progress = 0,
  segments = 20,
  color = COLORS.cyan,
  trackColor = COLORS.panelDeep,
  style,
  height = 13,
}) {
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
  const count = Math.max(1, Math.round(segments));
  const filled = Math.round(clamped * count);
  return (
    <View style={[styles.progressOuter, { backgroundColor: trackColor, height: height + 6 }, style]}>
      {Array.from({ length: count }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.progressSegment,
            {
              backgroundColor: index < filled ? color : 'rgba(255,255,255,0.07)',
              marginRight: index === count - 1 ? 0 : count > 24 ? 1 : 2,
            },
          ]}
        />
      ))}
    </View>
  );
}

export function PixelToggle({ value, onToggle, disabled = false, accessibilityLabel, testID }) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: Boolean(value), disabled }}
      disabled={disabled}
      onPress={onToggle}
      hitSlop={8}
    >
      {({ pressed }) => (
        <View style={[styles.toggleShadow, (disabled || pressed) && { opacity: disabled ? 0.45 : 0.85 }]}>
          <View
            style={[
              styles.toggleTrack,
              { backgroundColor: value ? COLORS.lime : COLORS.panelDeep },
            ]}
          >
            <View
              style={[
                styles.toggleKnob,
                { marginLeft: value ? 'auto' : 0, backgroundColor: value ? COLORS.ink : COLORS.muted },
              ]}
            />
          </View>
        </View>
      )}
    </Pressable>
  );
}

export function SectionTitle({ title, right, icon, style }) {
  return (
    <View style={[styles.sectionRow, style]}>
      <View style={styles.sectionLeft}>
        {icon ? <PixelIcon name={icon} size={2} color="cyan" style={{ marginRight: 8 }} /> : <View style={styles.sectionTick} />}
        <Text style={TYPE.label}>{title}</Text>
      </View>
      {right || null}
    </View>
  );
}

export function PixelDivider({ style }) {
  return (
    <View style={[styles.divider, style]}>
      {Array.from({ length: 18 }).map((_, index) => (
        <View key={index} style={styles.dividerPixel} />
      ))}
    </View>
  );
}

export function PixelModal({ visible, onRequestClose, children, style, dismissable = true }) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRequestClose}
    >
      <View style={styles.modalBackdrop}>
        {dismissable ? (
          <Pressable style={StyleSheet.absoluteFill} onPress={onRequestClose} accessibilityLabel="Close dialog" />
        ) : null}
        <View style={[styles.modalWrap, style]}>
          <View style={styles.modalShadow}>
            <View style={styles.modalFace}>{children}</View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function PixelStepper({
  value,
  onDecrease,
  onIncrease,
  canDecrease = true,
  canIncrease = true,
  testID,
  minusLabel = 'Decrease',
  plusLabel = 'Increase',
}) {
  return (
    <View style={styles.stepperRow}>
      <PixelButton
        label="-"
        tone="dark"
        size="sm"
        compact
        disabled={!canDecrease}
        onPress={onDecrease}
        accessibilityLabel={minusLabel}
        style={styles.stepperButton}
        testID={testID ? `${testID}-minus` : undefined}
      />
      <Text style={[styles.stepperValue, { flex: 1 }]} numberOfLines={1}>
        {value}
      </Text>
      <PixelButton
        label="+"
        tone="cyan"
        size="sm"
        compact
        disabled={!canIncrease}
        onPress={onIncrease}
        accessibilityLabel={plusLabel}
        style={styles.stepperButton}
        testID={testID ? `${testID}-plus` : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hardShadow: {
    backgroundColor: COLORS.outline,
    paddingRight: 4,
    paddingBottom: 4,
  },
  cardFace: {
    borderWidth: 3,
    borderColor: COLORS.outline,
  },
  fullWidth: {
    width: '100%',
  },
  buttonShadow: {
    backgroundColor: COLORS.outline,
    paddingRight: 4,
    paddingBottom: 4,
  },
  buttonPressed: {
    transform: [{ translateX: 2 }, { translateY: 3 }],
  },
  disabled: {
    opacity: 0.42,
  },
  buttonFace: {
    borderWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonCompact: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonTextWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    fontFamily: FONTS.press,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  buttonSublabel: {
    fontFamily: FONTS.body,
    fontSize: 16,
    lineHeight: 16,
    marginTop: 4,
    opacity: 0.85,
    textAlign: 'center',
  },
  progressOuter: {
    borderWidth: 3,
    borderColor: COLORS.outline,
    padding: 3,
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
  },
  progressSegment: {
    flex: 1,
  },
  toggleShadow: {
    backgroundColor: COLORS.outline,
    paddingRight: 3,
    paddingBottom: 3,
    alignSelf: 'flex-start',
  },
  toggleTrack: {
    width: 54,
    height: 30,
    borderWidth: 3,
    borderColor: COLORS.outline,
    padding: 3,
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleKnob: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: COLORS.outline,
    borderRadius: 0,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  sectionTick: {
    width: 10,
    height: 10,
    backgroundColor: COLORS.cyan,
    marginRight: 8,
    borderWidth: 2,
    borderColor: COLORS.outline,
  },
  divider: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 12,
  },
  dividerPixel: {
    width: 10,
    height: 3,
    backgroundColor: COLORS.panelLight,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 6, 13, 0.84)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  modalWrap: {
    width: '100%',
    maxWidth: 390,
  },
  modalShadow: {
    backgroundColor: COLORS.outline,
    paddingRight: 5,
    paddingBottom: 5,
  },
  modalFace: {
    backgroundColor: COLORS.panel,
    borderWidth: 3,
    borderColor: COLORS.outline,
    padding: 20,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepperButton: {
    minWidth: 44,
  },
  stepperValue: {
    fontFamily: FONTS.press,
    fontSize: 11,
    lineHeight: 18,
    color: COLORS.ink,
    textAlign: 'center',
  },
});

export const COMMON_TEXT = {
  kicker: {
    ...TYPE.micro,
    color: COLORS.cyan,
    textTransform: 'uppercase',
  },
};
