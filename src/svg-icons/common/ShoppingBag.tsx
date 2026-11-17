import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Path, Svg } from 'react-native-svg';

import { IconProps } from '../../types';

/** Shopping bag outline (product cards / order summary menu item). */
export const ShoppingBagIcon = ({ stroke }: IconProps): JSX.Element => {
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
      <Path d="M4 7h14l-1 12.5a1 1 0 0 1-1 .5H6a1 1 0 0 1-1-.5L4 7Z" {...line} />
      <Path d="M8 9V6a3 3 0 0 1 6 0v3" {...line} />
    </Svg>
  );
};
