import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import type { Message } from '@/types';
import { LineChatBanner } from '../LineChatBanner';
import { StickerBubble } from '../StickerBubble';

// SmartBiz: LINE sticker display and group banner (custom/docs/specs/mobile-chat-parity.md §3.4.3-4).
const mockMessages = [{ id: 55, content: 'สวัสดี' }];
jest.mock('@/hooks', () => ({ useAppSelector: () => mockMessages }));
jest.mock('@/context', () => ({ useChatWindowContext: () => ({ conversationId: 9 }) }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({ style: (...classes: unknown[]) => ({ classes }), color: () => '#000' }),
}));
jest.mock('../../message-components/ReplyMessageBubble', () => ({
  ReplyMessageBubble: 'ReplyMessageBubble',
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));

const render = (element: React.ReactElement) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(element);
  });
  return r;
};
const url = 'https://stickershop.line-scdn.net/stickershop/v1/sticker/1988/android/sticker.png';

describe('StickerBubble', () => {
  it('shows the sticker image at about 120 dp', () => {
    const r = render(
      <StickerBubble item={{ id: 1, contentAttributes: {} } as Message} url={url} variant="user" />,
    );
    const image = r.root.findByType('Image' as unknown as React.ElementType);
    expect(image.props.source).toEqual({ uri: url });
    expect(image.props.style).toEqual({ classes: ['size-[120px]'] });
    expect(image.props.accessibilityLabel).toBe('CONVERSATION.LINE.STICKER');
    expect(r.root.findAllByType('ReplyMessageBubble' as unknown as React.ElementType)).toHaveLength(
      0,
    );
  });

  it('shows the quoted message of a sticker sent as a reply', () => {
    const item = { id: 1, contentAttributes: { inReplyTo: 55 } } as Message;
    const r = render(<StickerBubble item={item} url={url} variant="agent" />);
    const reply = r.root.findByType('ReplyMessageBubble' as unknown as React.ElementType);
    expect(reply.props.replyMessage).toEqual(mockMessages[0]);
  });
});

describe('LineChatBanner', () => {
  it('says the message was written in a LINE group or room', () => {
    expect(render(<LineChatBanner chat="group" />).root.findByType(Text).props.children).toBe(
      'CONVERSATION.LINE.GROUP_BANNER',
    );
    expect(render(<LineChatBanner chat="room" />).root.findByType(Text).props.children).toBe(
      'CONVERSATION.LINE.ROOM_BANNER',
    );
  });
});
