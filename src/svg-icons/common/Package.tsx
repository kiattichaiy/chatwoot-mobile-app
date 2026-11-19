import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Path, Svg } from 'react-native-svg';

import { IconProps } from '../../types';

/** Parcel box outline (orders menu item). */
export const PackageIcon = ({ stroke }: IconProps): JSX.Element => {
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
      <Path d="M11 2.5 3.5 6.5v9L11 19.5l7.5-4v-9L11 2.5Z" {...line} />
      <Path d="M3.5 6.5 11 10.5l7.5-4M11 10.5v9" {...line} />
      <Path d="m7.25 4.5 7.5 4" {...line} />
    </Svg>
  );
};
