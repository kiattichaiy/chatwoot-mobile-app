// SmartBiz: a LINE sticker, customer's or ours, shown as its image without a bubble colour
// (custom/docs/specs/mobile-chat-parity.md §3.4.3); a sticker sent as a reply shows the quoted message.
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';

import { useChatWindowContext } from '@/context';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { getMessagesByConversationId } from '@/store/conversation/conversationSelectors';
import { useTailwind } from '@/theme/useTailwind';
import type { Message } from '@/types';
import { ReplyMessageBubble } from '../message-components/ReplyMessageBubble';

type StickerBubbleProps = { item: Message; url: string; variant: string };

export const StickerBubble = ({ item, url, variant }: StickerBubbleProps) => {
  const tailwind = useTailwind();
  const { conversationId } = useChatWindowContext();
  const messages = useAppSelector(state => getMessagesByConversationId(state, { conversationId }));
  const inReplyTo = item.contentAttributes?.inReplyTo;
  const replyMessage = useMemo(
    () => (inReplyTo ? messages.find(message => message.id === inReplyTo) || null : null),
    [messages, inReplyTo],
  );

  return (
    <View>
      {replyMessage ? <ReplyMessageBubble replyMessage={replyMessage} variant={variant} /> : null}
      <Image
        source={{ uri: url }}
        style={tailwind.style('size-[120px]')}
        contentFit="contain"
        accessibilityLabel={i18n.t('CONVERSATION.LINE.STICKER')}
      />
    </View>
  );
};
