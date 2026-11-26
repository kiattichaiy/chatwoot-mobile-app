import React from 'react';
import { Text } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import type { Conversation } from '@/types';

// SmartBiz: 📌 team pin, 📍 my pin; team wins when both (custom/docs/specs/mobile-chat-parity.md §3.2.2).
export const PinMark = ({ teamPin, myPin }: Partial<Pick<Conversation, 'teamPin' | 'myPin'>>) => {
  const tailwind = useTailwind();
  if (!teamPin && !myPin) return null;

  return (
    <Text
      style={tailwind.style('text-xs')}
      accessibilityLabel={i18n.t(teamPin ? 'CONVERSATION.PINS.TEAM' : 'CONVERSATION.PINS.ME')}>
      {teamPin ? '📌' : '📍'}
    </Text>
  );
};
