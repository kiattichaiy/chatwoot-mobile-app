import React from 'react';
import { Alert } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { useAppDispatch } from '@/hooks';
import { conversationActions } from '@/store/conversation/conversationActions';
import type { GenericListType } from '@/types';
import { ConversationPinActions } from '../ConversationPinActions';

// SmartBiz: pinned chats (custom/docs/specs/mobile-chat-parity.md §3.2.3, §3.2.5).
jest.mock('@/hooks', () => ({ useAppDispatch: jest.fn() }));
jest.mock('@/components-next/list-components', () => ({ SettingsList: 'SettingsList' }));
jest.mock('@/store/conversation/conversationActions', () => ({
  conversationActions: { togglePin: jest.fn(arg => ({ type: 'togglePin', arg })) },
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));

const teamPin = { pinnedBy: { id: 2, name: 'cs' }, pinnedAt: 3 };
const render = (props: React.ComponentProps<typeof ConversationPinActions>) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<ConversationPinActions {...props} />);
  });
  return r;
};
const list = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findByType('SettingsList' as unknown as React.ElementType).props;
const rows = (r: TestRenderer.ReactTestRenderer): GenericListType[] => list(r).list;

describe('ConversationPinActions', () => {
  let unwrap: jest.Mock;
  beforeEach(() => {
    jest.clearAllMocks();
    unwrap = jest.fn().mockResolvedValue({});
    (useAppDispatch as jest.Mock).mockReturnValue(jest.fn(() => ({ unwrap })));
  });

  it('shows a switch for me and one for the team with the current pins', () => {
    const r = render({ conversationId: 4, teamPin, myPin: null });
    expect(list(r).sectionTitle).toBe('CONVERSATION.PINS.TITLE');
    expect(rows(r).map(row => [row.title, row.checked])).toEqual([
      ['CONVERSATION.PINS.ME', false],
      ['CONVERSATION.PINS.TEAM', true],
    ]);
  });

  it('switches a pin on and off', async () => {
    const r = render({ conversationId: 4, teamPin, myPin: null });
    await act(async () => rows(r)[0].onPressListItem?.());
    await act(async () => rows(r)[1].onPressListItem?.());

    expect(conversationActions.togglePin).toHaveBeenNthCalledWith(1, {
      conversationId: 4,
      scope: 'me',
      pinned: true,
    });
    expect(conversationActions.togglePin).toHaveBeenNthCalledWith(2, {
      conversationId: 4,
      scope: 'team',
      pinned: false,
    });
  });

  it('shows the error the server returned', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    unwrap.mockRejectedValueOnce({ error: 'ปักหมุดได้สูงสุด 100 รายการ' });
    const r = render({ conversationId: 4, teamPin: null, myPin: null });
    await act(async () => rows(r)[1].onPressListItem?.());

    expect(alert).toHaveBeenCalledWith('CONVERSATION.PINS.ERROR', 'ปักหมุดได้สูงสุด 100 รายการ');
  });

  it('is hidden when the server has no pins (older than SmartBiz Web 1.23.0)', () => {
    expect(render({ conversationId: 4, teamPin: undefined, myPin: undefined }).toJSON()).toBeNull();
  });
});
