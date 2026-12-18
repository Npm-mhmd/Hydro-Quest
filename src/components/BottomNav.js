import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../design/theme';
import { PixelIcon } from './PixelSprite';

export const TABS = [
  { id: 'home', label: 'HOME', icon: 'home' },
  { id: 'quests', label: 'QUESTS', icon: 'quests' },
  { id: 'stats', label: 'STATS', icon: 'stats' },
  { id: 'shop', label: 'SHOP', icon: 'shop' },
  { id: 'settings', label: 'SETUP', icon: 'settings' },
];

export function BottomNav({ activeTab, onChange, questBadge = 0, bottomInset = 0 }) {
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(6, bottomInset) }]}>
      {TABS.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <Pressable
            key={tab.id}
            testID={`nav-${tab.id}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            onPress={() => onChange(tab.id)}
            style={({ pressed }) => [styles.tab, active && styles.tabActive, pressed && { opacity: 0.75 }]}
          >
            {active ? <View style={styles.activeStripe} /> : null}
            <View style={styles.iconWrap}>
              <PixelIcon name={tab.icon} size={3} color={active ? 'cyan' : 'dim'} />
              {tab.id === 'quests' && questBadge > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{questBadge > 9 ? '9+' : questBadge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.panelDeep,
    borderTopWidth: 3,
    borderTopColor: COLORS.outline,
    paddingTop: 5,
    paddingHorizontal: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    minHeight: 56,
    position: 'relative',
  },
  tabActive: {
    backgroundColor: COLORS.panelLight,
  },
  activeStripe: {
    position: 'absolute',
    top: -5,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: COLORS.cyan,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 2,
    backgroundColor: COLORS.coral,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 8,
    color: COLORS.ink,
  },
  label: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.dim,
    letterSpacing: 0.2,
  },
  labelActive: {
    color: COLORS.cyan,
  },
});
