import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../design/theme';
import { PixelSprite } from './PixelSprite';
import { SPRITE_GRIDS } from '../design/art';

const BOOT_PALETTE = {
  k: '#071120',
  b: '#35D6F4',
  h: '#B9F8FF',
  w: '#FFFFFF',
  e: '#071120',
  p: '#FF7FA6',
  m: '#071120',
};

export function LoadingScreen({ message = 'LOADING QUEST...' }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.logoBox}>
        <PixelSprite grid={SPRITE_GRIDS.droplet} palette={BOOT_PALETTE} pixelSize={7} />
      </View>
      <Text style={styles.title}>HYDRO QUEST</Text>
      <Text style={styles.message}>{message}</Text>
      <View style={styles.dots}>
        <View style={[styles.dot, { backgroundColor: COLORS.cyan }]} />
        <View style={[styles.dot, { backgroundColor: COLORS.amber }]} />
        <View style={[styles.dot, { backgroundColor: COLORS.lime }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: COLORS.bgApp,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoBox: {
    backgroundColor: COLORS.panelLight,
    borderWidth: 3,
    borderColor: COLORS.outline,
    padding: 14,
    marginBottom: 22,
  },
  title: {
    fontFamily: 'monospace',
    fontWeight: '900',
    fontSize: 22,
    letterSpacing: 2,
    color: COLORS.ink,
    marginBottom: 10,
    textAlign: 'center',
  },
  message: {
    fontFamily: 'monospace',
    fontSize: 13,
    letterSpacing: 1,
    color: COLORS.cyan,
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
  },
  dot: {
    width: 10,
    height: 10,
    borderWidth: 2,
    borderColor: COLORS.outline,
  },
});
