// SmartBiz: a customer's message written in a LINE group or room is filed under their own conversation and
// the answer goes to their 1:1 chat (custom/docs/specs/mobile-chat-parity.md §3.4.4, content_attributes.line_chat).
import React from 'react';
import { Text } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

export const LineChatBanner = ({ chat }: { chat: 'group' | 'room' }) => {
  const tailwind = useTailwind();
  return (
    <Text style={tailwind.style('mb-1 mx-3 text-xs font-inter-medium-24 text-gray-700')}>
      {i18n.t(chat === 'room' ? 'CONVERSATION.LINE.ROOM_BANNER' : 'CONVERSATION.LINE.GROUP_BANNER')}
    </Text>
  );
};
