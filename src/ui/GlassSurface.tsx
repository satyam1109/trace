import React, { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from './Svg';
import { useTheme } from './theme';
import { glassBackdropStyle } from './glassFeedback';

/** Solid Carbon surfaces retain subtle depth without tinting or blurring their text. */
export function glassSurfaceStyle(color: string, dark: boolean): ViewStyle {
  return {
    backgroundColor: color,
    borderWidth: 1,
    borderColor: dark ? '#384458' : '#CCD4E4',
    borderTopColor: dark ? '#46536A' : '#FFFFFF',
    borderBottomColor: dark ? '#283243' : '#D6DDED',
    boxShadow: dark ? '0 3px 10px #05091324' : '0 3px 12px #1A2D5710',
  };
}

export function GlassFinish({
  radius = 18,
  light,
  frosted = false,
}: {
  radius?: number;
  light?: boolean;
  frosted?: boolean;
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
      testID={
        frosted
          ? isLight
            ? 'glass-finish-light'
            : 'glass-finish-dark'
          : 'surface-finish'
      }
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
              stopOpacity={
                frosted ? (isLight ? 0.3 : 0.09) : isLight ? 0.045 : 0.025
              }
            />
            <Stop
              offset="0.46"
              stopColor="#FFFFFF"
              stopOpacity={frosted ? 0.025 : 0}
            />
            <Stop
              offset="1"
              stopColor="#ACC2FF"
              stopOpacity={frosted ? 0.025 : 0}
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
