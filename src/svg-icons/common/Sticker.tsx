import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Circle, Path, Svg } from 'react-native-svg';

import { IconProps } from '../../types';

/** Smiling face outline (LINE sticker menu item). */
export const StickerIcon = ({ stroke }: IconProps): JSX.Element => {
  const tailwind = useTailwind();
  const color = stroke ?? tailwind.color('text-gray-950');
  const line = {
    stroke: color,
    strokeOpacity: 0.565,
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <Svg width="100%" height="100%" viewBox="0 0 22 22" fill="none">
      <Circle cx="11" cy="11" r="9" {...line} />
      <Path d="M7.5 13.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8M8 8.5h.01M14 8.5h.01" {...line} />
    </Svg>
  );
};
