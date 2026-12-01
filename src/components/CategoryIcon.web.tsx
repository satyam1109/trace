import React, { useId } from 'react';
import artwork from './category-art.json';
import { Icon } from './Icon';

type Props = { name: string; size?: number; color?: string };
const icons = artwork.icons as Record<
  string,
  { d: string; fill: string; opacity?: number }[]
>;
export function CategoryIcon({ name, size = 36, color }: Props) {
  const id = useId().replace(/:/g, '');
  const layers = icons[name];
  if (!layers) return <Icon name={name} size={size * 0.7} color={color} />;
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      style={{ flexShrink: 0 }}
    >
      <defs>
        {Object.entries(artwork.gradients).map(([key, stops]) => (
          <linearGradient
            key={key}
            id={`${id}-${key}`}
            x1="0"
            y1="0"
            x2="80%"
            y2="100%"
          >
            {stops.map((stop, i) => (
              <stop key={stop} offset={`${i * 50}%`} stopColor={stop} />
            ))}
          </linearGradient>
        ))}
      </defs>
      {layers.map((layer, i) => (
        <path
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
    </svg>
  );
}
