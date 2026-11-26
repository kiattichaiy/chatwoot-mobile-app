import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { MESSAGE_TYPES } from '@/constants';
import type { Message } from '@/types';
import { ConversationLastMessage } from '../ConversationLastMessage';

// SmartBiz: the list preview of a LINE sticker says "สติกเกอร์" (mobile-chat-parity.md §3.4.3).
jest.mock('@/components-next/native-components', () => {
  const { View } = jest.requireActual('react-native');
  return { NativeView: View };
});
jest.mock('@/components-next', () => ({ Icon: 'Icon' }));
jest.mock('@/svg-icons', () => new Proxy({}, { get: () => 'SvgIcon' }));
jest.mock('@/utils', () => ({ IOS_LIST_TEXT: {}, useIOSListText: () => false }));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({ style: () => ({}), color: () => '#000' }),
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));

const preview = (message: Partial<Message>) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <ConversationLastMessage numberOfLines={1} lastMessage={message as Message} />,
    );
  });
  return r.root
    .findAllByType(Text)
    .flatMap(node => [node.props.children].flat())
    .filter(child => typeof child === 'string');
};

describe('ConversationLastMessage', () => {
  it('shows a sticker as "sticker", from the customer or from us', () => {
    const content = '![sticker-1988](https://stickershop.line-scdn.net/x/sticker.png)';
    expect(
      preview({
        contentType: 'sticker' as Message['contentType'],
        content,
        messageType: MESSAGE_TYPES.INCOMING,
      }),
    ).toContain('CONVERSATION.LINE.STICKER');
    expect(
      preview({
        contentType: 'sticker' as Message['contentType'],
        content,
        messageType: MESSAGE_TYPES.OUTGOING,
      }),
    ).toContain('CONVERSATION.LINE.STICKER');
  });
});
