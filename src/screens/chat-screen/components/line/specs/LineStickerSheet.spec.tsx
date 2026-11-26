import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { conversationActions } from '@/store/conversation/conversationActions';
import { setQuoteMessage } from '@/store/conversation/sendMessageSlice';
import { STICKER_PACKAGES, stickerImageUrl } from '@/utils/line/lineStickers';
import { LineStickerSheet } from '../LineStickerSheet';

// SmartBiz: LINE sticker sheet (custom/docs/specs/mobile-chat-parity.md §3.4.2).
const mockDispatch = jest.fn();
const mockDismiss = jest.fn();
const mockState = {
  auth: { user: { id: 3, avatar_url: 'https://a/me.png', name: 'Agent' } },
  sendMessage: { quoteMessage: { id: 55 } as { id: number } | null },
};
jest.mock('@/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));
jest.mock('@/context', () => ({
  useRefsContext: () => ({ lineStickerSheetRef: { current: { dismiss: mockDismiss } } }),
}));
jest.mock('@/components-next/common/sheet/Sheet', () => {
  const { View } = jest.requireActual('react-native');
  return { Sheet: ({ children }: { children: React.ReactNode }) => <View>{children}</View> };
});
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ style: () => ({}) }) }));
jest.mock('@/store/conversation/conversationActions', () => ({
  conversationActions: { sendMessage: jest.fn(arg => ({ type: 'sendMessage', arg })) },
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));

const render = () => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<LineStickerSheet conversationId={9} />);
  });
  return r;
};
const pressables = (r: TestRenderer.ReactTestRenderer, prefix: string) =>
  r.root.findAll(
    node => String(node.props.testID ?? '').startsWith(prefix) && !!node.props.onPress,
  );

describe('LineStickerSheet', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState.sendMessage.quoteMessage = { id: 55 };
  });

  it('has one tab per package, its icon the first sticker, and a grid of the chosen package', () => {
    const r = render();
    const tabs = pressables(r, 'line-sticker-tab-');
    expect(tabs).toHaveLength(15);
    expect(tabs[0].findByType('Image' as unknown as React.ElementType).props.source).toEqual({
      uri: stickerImageUrl(String(STICKER_PACKAGES[0].first)),
    });
    expect(pressables(r, 'line-sticker-id-')).toHaveLength(STICKER_PACKAGES[0].count);

    act(() => tabs[3].props.onPress());
    const grid = pressables(r, 'line-sticker-id-');
    expect(grid).toHaveLength(STICKER_PACKAGES[3].count);
    expect(grid[0].props.testID).toBe(`line-sticker-id-${STICKER_PACKAGES[3].first}`);
  });

  it('sends the tapped sticker as a reply, clears the reply and closes', () => {
    const r = render();
    act(() => pressables(r, 'line-sticker-id-')[1].props.onPress());

    expect(conversationActions.sendMessage).toHaveBeenCalledWith({
      conversationId: 9,
      private: false,
      sender: { id: 3, thumbnail: 'https://a/me.png', name: 'Agent' },
      message: `![sticker-1989](${stickerImageUrl('1989')})`,
      contentAttributes: { line_sticker: { package_id: '446', sticker_id: '1989' }, inReplyTo: 55 },
    });
    expect(mockDispatch).toHaveBeenCalledWith(setQuoteMessage(null));
    expect(mockDismiss).toHaveBeenCalled();
  });

  it('sends without reply-to when none is picked', () => {
    mockState.sendMessage.quoteMessage = null;
    const r = render();
    act(() => pressables(r, 'line-sticker-id-')[0].props.onPress());

    expect(
      (conversationActions.sendMessage as unknown as jest.Mock).mock.calls[0][0].contentAttributes,
    ).toEqual({
      line_sticker: { package_id: '446', sticker_id: '1988' },
    });
  });
});
