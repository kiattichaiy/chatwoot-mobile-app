import React from 'react';
import { ActivityIndicator, Alert, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { useAppDispatch } from '@/hooks';
import { conversationActions } from '@/store/conversation/conversationActions';
import type { Conversation } from '@/types';
import { AiModeBar } from '../AiModeBar';

// SmartBiz: who answers the chat (custom/docs/specs/mobile-chat-parity.md §3.3).
jest.mock('@/hooks', () => ({ useAppDispatch: jest.fn() }));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({ style: () => ({}), color: () => '#000' }),
}));
jest.mock('@/store/conversation/conversationActions', () => ({
  conversationActions: { setAiMode: jest.fn(arg => ({ type: 'setAiMode', arg })) },
}));
jest.mock('@/i18n', () => ({
  t: (key: string, options?: object) => (options ? `${key} ${JSON.stringify(options)}` : key),
}));

const chat = (fields: Partial<Conversation>) =>
  ({
    id: 4,
    status: 'open',
    aiMode: 'staff',
    aiStaffTimeout: 0,
    aiAvailable: true,
    ...fields,
  }) as Conversation;
const render = (conversation: Conversation) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<AiModeBar conversation={conversation} />);
  });
  return r;
};
const button = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAll(node => node.props.accessibilityRole === 'button' && !!node.props.onPress)[0];
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAllByType(Text).map(node => [node.props.children].flat().join(''));

describe('AiModeBar', () => {
  let unwrap: jest.Mock;
  beforeEach(() => {
    jest.clearAllMocks();
    unwrap = jest.fn().mockResolvedValue({});
    (useAppDispatch as jest.Mock).mockReturnValue(jest.fn(() => ({ unwrap })));
  });

  it('says the AI answers and offers to take the chat over', async () => {
    const r = render(chat({ aiMode: 'ai' }));
    expect(texts(r)).toEqual([
      '🤖 CONVERSATION.AI_MODE.AI_ACTIVE',
      'CONVERSATION.AI_MODE.TAKE_OVER',
    ]);

    await act(async () => button(r).props.onPress());
    expect(conversationActions.setAiMode).toHaveBeenCalledWith({
      conversationId: 4,
      mode: 'staff',
    });
  });

  it('says staff answers, with the timeout hint, and offers to let the AI answer', async () => {
    const r = render(chat({ aiStaffTimeout: 5 }));
    expect(texts(r)).toEqual([
      '👤 CONVERSATION.AI_MODE.STAFF_ACTIVE',
      'CONVERSATION.AI_MODE.TIMEOUT_HINT {"minutes":5}',
      'CONVERSATION.AI_MODE.LET_AI',
    ]);

    await act(async () => button(r).props.onPress());
    expect(conversationActions.setAiMode).toHaveBeenCalledWith({ conversationId: 4, mode: 'ai' });
  });

  it('explains when the AI cannot answer now', () => {
    const r = render(chat({ aiStaffTimeout: 5, aiAvailable: false }));
    expect(texts(r)).toContain('CONVERSATION.AI_MODE.UNAVAILABLE');
    expect(texts(r)).not.toContain('CONVERSATION.AI_MODE.TIMEOUT_HINT {"minutes":5}');
  });

  it('shows a spinner while waiting, then the server message on failure', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    let fail!: (reason: unknown) => void;
    unwrap.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
    const r = render(chat({}));

    act(() => {
      button(r).props.onPress();
    });
    expect(r.root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(button(r).props.disabled).toBe(true);

    await act(async () => fail({ error: 'ยังไม่ได้ตั้งค่า AI' }));
    expect(alert).toHaveBeenCalledWith('CONVERSATION.AI_MODE.ERROR', 'ยังไม่ได้ตั้งค่า AI');
    expect(r.root.findAllByType(ActivityIndicator)).toHaveLength(0);
  });

  it('falls back to the generic error text', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    unwrap.mockRejectedValueOnce({});
    const r = render(chat({}));
    await act(async () => button(r).props.onPress());
    expect(alert).toHaveBeenCalledWith('CONVERSATION.AI_MODE.ERROR', 'CONVERSATION.AI_MODE.ERROR');
  });

  it('is hidden without an AI on the inbox, on older servers and for closed chats', () => {
    expect(render(chat({ aiMode: null })).toJSON()).toBeNull();
    expect(render(chat({ aiMode: undefined })).toJSON()).toBeNull();
    expect(render(chat({ status: 'resolved' })).toJSON()).toBeNull();
    expect(render(chat({ status: 'snoozed' })).toJSON()).toBeNull();
  });
});
