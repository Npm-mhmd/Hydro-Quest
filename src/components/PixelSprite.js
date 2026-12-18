import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { BUDDY_ART, ICON_GRIDS, SPRITE_GRIDS, getBuddyArt } from '../design/art';
import { ICON_PALETTE } from '../design/theme';

const runCache = new Map();

function getRuns(grid) {
  if (runCache.has(grid)) return runCache.get(grid);
  const rows = grid.map((row) => row.split(''));
  const cols = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const runs = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const char = row[x];
      if (char === '.') {
        x += 1;
        continue;
      }
      let width = 1;
      while (x + width < row.length && row[x + width] === char) width += 1;
      runs.push({ x, y, width, char });
      x += width;
    }
  });
  const result = { runs, cols, rows: rows.length };
  runCache.set(grid, result);
  return result;
}

/**
 * Renders a grid of chunky pixels using merged horizontal runs (fewer views
 * than one view per pixel, with true crisp pixel edges on every platform).
 */
export function PixelSprite({ grid, palette, pixelSize = 4, style, opacity = 1 }) {
  const { runs, cols, rows } = useMemo(() => getRuns(grid), [grid]);
  return (
    <View
      pointerEvents="none"
      style={[
        {
          width: cols * pixelSize,
          height: rows * pixelSize,
          opacity,
        },
        style,
      ]}
    >
      {runs.map((run, index) => (
        <View
          key={`${run.y}-${run.x}-${index}`}
          style={{
            position: 'absolute',
            left: run.x * pixelSize,
            top: run.y * pixelSize,
            width: run.width * pixelSize,
            height: pixelSize,
            backgroundColor: palette[run.char] || '#FF00FF',
          }}
        />
      ))}
    </View>
  );
}

export function PixelIcon({ name, size = 3, color = 'light', palette, style }) {
  const grid = ICON_GRIDS[name] || ICON_GRIDS.droplet;
  const resolvedPalette = palette || ICON_PALETTE[color] || ICON_PALETTE.light;
  return <PixelSprite grid={grid} palette={resolvedPalette} pixelSize={size} style={style} />;
}

export function WeatherIcon({ icon, size = 4, style }) {
  const grid = ICON_GRIDS[icon] || ICON_GRIDS.sun;
  const palette = ICON_PALETTE[icon] || ICON_PALETTE.sun;
  return <PixelSprite grid={grid} palette={palette} pixelSize={size} style={style} />;
}

/**
 * The animated pixel buddy. Bobs gently in place like an idle RPG sprite.
 */
export function BuddySprite({ buddyId = 'pip', pixelSize = 8, animated = true, style, paletteOverride }) {
  const art = getBuddyArt(buddyId);
  const palette = paletteOverride ? { ...art.palette, ...paletteOverride } : art.palette;
  const grid = SPRITE_GRIDS[art.sprite] || SPRITE_GRIDS.droplet;
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) {
      bob.setValue(0);
      return undefined;
    }
    const useNativeDriver = Platform.OS !== 'web';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: -3,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [animated, bob]);

  return (
    <Animated.View style={[{ transform: [{ translateY: bob }] }, style]}>
      <PixelSprite grid={grid} palette={palette} pixelSize={pixelSize} />
    </Animated.View>
  );
}

export function BuddyFrame({ buddyId = 'pip', size = 88, style }) {
  const art = getBuddyArt(buddyId);
  const grid = SPRITE_GRIDS[art.sprite] || SPRITE_GRIDS.droplet;
  const cols = grid[0].length;
  const rows = grid.length;
  const pixelSize = Math.max(2, Math.floor(Math.min(size / cols, size / rows)));
  const width = cols * pixelSize;
  const height = rows * pixelSize;
  return (
    <View style={[{ width, height, alignItems: 'center', justifyContent: 'center' }, style]}>
      <BuddySprite buddyId={buddyId} pixelSize={pixelSize} animated />
    </View>
  );
}

export { BUDDY_ART };
