import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Path, Rect, Svg } from 'react-native-svg';

import { IconProps } from '../../types';

/** QR code outline (PromptPay payment request menu item). */
export const QrCodeIcon = ({ stroke }: IconProps): JSX.Element => {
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
      <Rect x="2" y="2" width="7" height="7" rx="1" {...line} />
      <Rect x="13" y="2" width="7" height="7" rx="1" {...line} />
      <Rect x="2" y="13" width="7" height="7" rx="1" {...line} />
      <Path d="M13 13h3v3M20 13v.01M13 20h.01M16.5 20H20v-3.5" {...line} />
    </Svg>
  );
};
