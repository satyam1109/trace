import React, { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from './Svg';
import { useTheme } from './theme';
import { glassBackdropStyle } from './glassFeedback';

/** Tint the surface, never its content. Native keeps an inexpensive layered finish. */
export function glassSurfaceStyle(color: string, dark: boolean): ViewStyle {
  return {
    backgroundColor: /^#[0-9a-f]{6}$/i.test(color)
      ? `${color}${dark ? 'CF' : 'C9'}`
      : color,
    borderWidth: 1,
    borderColor: dark ? '#BDDFFF30' : '#FFFFFFB8',
    borderTopColor: dark ? '#D9EEFF66' : '#FFFFFFF0',
    borderBottomColor: dark ? '#81AFD92B' : '#8FB8DB55',
    boxShadow: dark ? '0 7px 20px #0316282B' : '0 6px 18px #2B5D8B12',
  };
}

export function GlassFinish({
  radius = 18,
  light,
}: {
  radius?: number;
  light?: boolean;
}) {
  const { dark } = useTheme();
  const isLight = light ?? !dark;
  const gradient = `frost${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={isLight ? 'glass-finish-light' : 'glass-finish-dark'}
      style={[
        StyleSheet.absoluteFill,
        glassBackdropStyle,
        { borderRadius: radius, overflow: 'hidden' },
      ]}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={gradient} x1="0%" y1="0%" x2="75%" y2="100%">
            <Stop
              offset="0"
              stopColor="#FFFFFF"
              stopOpacity={isLight ? 0.3 : 0.09}
            />
            <Stop
              offset="0.46"
              stopColor="#FFFFFF"
              stopOpacity={isLight ? 0.05 : 0.015}
            />
            <Stop
              offset="1"
              stopColor="#8CC8FF"
              stopOpacity={isLight ? 0.035 : 0.025}
            />
          </LinearGradient>
        </Defs>
        <Rect
          width="100%"
          height="100%"
          rx={radius}
          fill={`url(#${gradient})`}
        />
      </Svg>
    </View>
  );
}

export function GlassPanel({
  children,
  style,
  testID,
  radius = 18,
  light,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  radius?: number;
  light?: boolean;
}) {
  const { colors: c, dark } = useTheme();
  const color = StyleSheet.flatten(style)?.backgroundColor;
  return (
    <View
      testID={testID}
      style={[
        style,
        glassSurfaceStyle(
          typeof color === 'string' ? color : c.surface,
          light === undefined ? dark : !light,
        ),
        { borderRadius: radius },
      ]}
    >
      <GlassFinish radius={radius} light={light} />
      {children}
    </View>
  );
}
