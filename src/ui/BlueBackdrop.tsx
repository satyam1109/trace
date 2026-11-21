import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from './Svg';
import { useTheme } from './theme';

/** A native SVG gradient; no bitmap, network asset or extra animation work. */
export function BlueBackdrop() {
  const { colors: c } = useTheme();
  const gradientId = `ocean${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={gradientId} x1="0%" y1="10%" x2="100%" y2="100%">
            <Stop offset="0" stopColor={c.heroStart} />
            <Stop offset="0.55" stopColor={c.heroMiddle} />
            <Stop offset="1" stopColor={c.heroEnd} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
      </Svg>
    </View>
  );
}

export function BlueAmbience() {
  const { dark } = useTheme();
  const glow = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Svg
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        viewBox="0 0 400 1000"
      >
        <Defs>
          <RadialGradient id={glow} cx="100%" cy="20%" rx="100%" ry="60%">
            <Stop
              offset="0"
              stopColor={dark ? '#7287AD' : '#FFFFFF'}
              stopOpacity={dark ? 0.025 : 0.25}
            />
            <Stop
              offset="1"
              stopColor={dark ? '#7287AD' : '#FFFFFF'}
              stopOpacity="0"
            />
          </RadialGradient>
        </Defs>
        <Rect width="400" height="1000" fill={`url(#${glow})`} />
      </Svg>
    </View>
  );
}
