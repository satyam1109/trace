import React, { useId } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import artwork from './category-art.json';
import { Icon } from './Icon';

export type CategoryIconProps = { name: string; size?: number; color?: string };
export const categoryArtwork = artwork.icons as Record<
  string,
  { d: string; fill: string; opacity?: number }[]
>;

/** Small vector sculptures: no bitmap downloads, 3D engine or animation loop. */
export function CategoryIcon({ name, size = 36, color }: CategoryIconProps) {
  const id = useId().replace(/:/g, '');
  const layers = categoryArtwork[name];
  if (!layers) return <Icon name={name} size={size * 0.7} color={color} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessible={false}>
      <Defs>
        {Object.entries(artwork.gradients).map(([key, stops]) => (
          <LinearGradient
            key={key}
            id={`${id}-${key}`}
            x1="0"
            y1="0"
            x2="0.8"
            y2="1"
          >
            {stops.map((stop, i) => (
              <Stop key={stop} offset={i / 2} stopColor={stop} />
            ))}
          </LinearGradient>
        ))}
      </Defs>
      {layers.map((layer, i) => (
        <Path
          key={i}
          d={layer.d}
          opacity={layer.opacity}
          fill={
            layer.fill.startsWith('#')
              ? layer.fill
              : `url(#${id}-${layer.fill})`
          }
        />
      ))}
    </Svg>
  );
}
