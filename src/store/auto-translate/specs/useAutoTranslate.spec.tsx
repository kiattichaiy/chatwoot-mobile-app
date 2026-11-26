import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import TestRenderer, { act } from 'react-test-renderer';

import { MESSAGE_TYPES } from '@/constants';
import conversationReducer, { addConversation } from '@/store/conversation/conversationSlice';
import { conversation } from '@/store/conversation/specs/conversationMockData';
import { AutoTranslateService } from '../autoTranslateService';
import autoTranslateReducer from '../autoTranslateSlice';
import { useAutoTranslate } from '../useAutoTranslate';

// SmartBiz: auto-translate in the open chat (custom/docs/specs/mobile-chat-parity.md §3.7.1-2).
let mockStore: ReturnType<typeof build>;
jest.mock('@/hooks', () => ({
  useAppDispatch: () => mockStore.dispatch,
  useAppSelector: (selector: (state: unknown) => unknown) => selector(mockStore.getState()),
}));
jest.mock('../autoTranslateService', () => ({
  AutoTranslateService: { fetchAccount: jest.fn(), googleConnected: jest.fn(), request: jest.fn() },
}));
jest.mock('@/utils/toastUtils', () => ({ showToast: jest.fn() }));
jest.mock('@/i18n', () => ({ locale: 'th', t: (key: string) => key }));

const service = AutoTranslateService as jest.Mocked<typeof AutoTranslateService>;
const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const customerMessage = (id: number) => ({
  id,
  conversationId: 9,
  messageType: MESSAGE_TYPES.INCOMING,
  contentType: 'text',
  content: 'Bonjour',
  private: false,
  contentAttributes: {},
  createdAt: id,
});

const build = () =>
  configureStore({
    reducer: {
      auth: (state = { user: { account_id: 1 } }) => state,
      conversations: conversationReducer,
      autoTranslate: autoTranslateReducer,
    },
  });

const Chat = () => {
  useAutoTranslate(9);
  return null;
};

describe('useAutoTranslate', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reads the account once and asks for the customer messages of the open chat', async () => {
    mockStore = build();
    mockStore.dispatch(
      addConversation({
        ...conversation,
        id: 9,
        messages: [customerMessage(1), customerMessage(2)],
      } as never),
    );
    service.fetchAccount.mockResolvedValue({
      features: { auto_translate: true, captain_tasks: true },
      settings: { auto_translate: true },
    });
    service.request.mockResolvedValue(undefined);

    let renderer!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(<Chat />);
      await flush();
    });
    await act(async () => {
      renderer.update(<Chat />);
      await flush();
    });

    expect(service.fetchAccount).toHaveBeenCalledTimes(1);
    expect(service.request).toHaveBeenCalledTimes(1);
    const [conversationId, ids] = service.request.mock.calls[0];
    expect(conversationId).toBe(9);
    expect([...ids].sort()).toEqual([1, 2]);
  });
});
