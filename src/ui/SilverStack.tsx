import React, { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Stop } from './Svg';

/** Static silver detail from the chosen concept. Decorative, never a balance. */
export function SilverStack() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const edge = `silverEdge${id}`,
    face = `silverFace${id}`;
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="silver-hero-art"
    >
      <Svg width={108} height={100} viewBox="0 0 158 128">
        <Defs>
          <LinearGradient id={edge} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0" stopColor="#303740" />
            <Stop offset="0.37" stopColor="#929DAE" />
            <Stop offset="0.67" stopColor="#4B5567" />
            <Stop offset="1" stopColor="#202734" />
          </LinearGradient>
          <LinearGradient id={face} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0" stopColor="#D1D7E1" />
            <Stop offset="0.49" stopColor="#737E90" />
            <Stop offset="1" stopColor="#303B50" />
          </LinearGradient>
        </Defs>
        <Ellipse
          cx={79}
          cy={106}
          rx={56}
          ry={16}
          fill="#080A0F"
          opacity={0.62}
        />
        <G rotation={-19} origin="81,66">
          {[70, 58, 46].map((y, index) => (
            <G key={y}>
              <Path
                d={`M35 ${y}v11c0 11 20 19 46 19s46-8 46-19V${y}`}
                fill={`url(#${edge})`}
                stroke="#ABB7CA"
                strokeWidth={0.45}
              />
              <Ellipse
                cx={81}
                cy={y}
                rx={46}
                ry={19}
                fill={`url(#${face})`}
                stroke="#D8DEEA"
                strokeOpacity={0.64}
              />
              {index === 2 ? (
                <>
                  <Ellipse
                    cx={81}
                    cy={y}
                    rx={36}
                    ry={14}
                    fill="none"
                    stroke="#D8DEEA"
                    strokeOpacity={0.65}
                    strokeWidth={0.7}
                  />
                  <Path
                    d="M65 47 81 38l16 9-16 9Z M72 47l9-5 9 5-9 5Z"
                    fill="none"
                    stroke="#E1E5EC"
                    strokeOpacity={0.88}
                  />
                </>
              ) : null}
            </G>
          ))}
        </G>
      </Svg>
    </View>
  );
}
