import { configureStore } from '@reduxjs/toolkit';

import { MESSAGE_TYPES } from '@/constants';
import type { Message } from '@/types';
import { showToast } from '@/utils/toastUtils';
import { AutoTranslateService } from '../autoTranslateService';
import reducer, { autoTranslateMessages, loadAutoTranslate } from '../autoTranslateSlice';

// SmartBiz: auto-translate of customer messages (custom/docs/specs/mobile-chat-parity.md §3.7).
jest.mock('../autoTranslateService', () => ({
  AutoTranslateService: { fetchAccount: jest.fn(), googleConnected: jest.fn(), request: jest.fn() },
}));
jest.mock('@/utils/toastUtils', () => ({ showToast: jest.fn() }));
jest.mock('@/i18n', () => ({ locale: 'th', t: (key: string) => key }));

const service = AutoTranslateService as jest.Mocked<typeof AutoTranslateService>;
const build = () => configureStore({ reducer: { autoTranslate: reducer } });
const message = (id: number) =>
  ({
    id,
    messageType: MESSAGE_TYPES.INCOMING,
    contentType: 'text',
    content: 'Bonjour',
    contentAttributes: {},
  }) as unknown as Message;
const ON = {
  features: { auto_translate: true, captain_tasks: true },
  settings: { auto_translate: true },
};

describe('auto-translate', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reads the account once it opens and asks for Google only when Google translates', async () => {
    const store = build();
    service.fetchAccount.mockResolvedValueOnce(ON);
    await store.dispatch(loadAutoTranslate(1));
    expect(store.getState().autoTranslate).toMatchObject({ accountId: 1, enabled: true });
    expect(service.googleConnected).not.toHaveBeenCalled();

    service.fetchAccount.mockResolvedValueOnce({
      features: { auto_translate: true },
      settings: { auto_translate: true, translation_provider: 'google_translate' },
    });
    service.googleConnected.mockResolvedValueOnce(false);
    await store.dispatch(loadAutoTranslate(2));
    expect(store.getState().autoTranslate).toMatchObject({ accountId: 2, enabled: false });
  });

  it('stays off when the account cannot be read (older server)', async () => {
    const store = build();
    service.fetchAccount.mockRejectedValueOnce(new Error('404'));
    await store.dispatch(loadAutoTranslate(1));
    expect(store.getState().autoTranslate.enabled).toBe(false);
  });

  it('asks once for each message and marks them waiting', async () => {
    const store = build();
    service.fetchAccount.mockResolvedValueOnce(ON);
    await store.dispatch(loadAutoTranslate(1));
    service.request.mockResolvedValue(undefined);

    await store.dispatch(
      autoTranslateMessages({ conversationId: 9, messages: [message(1), message(2)] }),
    );
    await store.dispatch(
      autoTranslateMessages({ conversationId: 9, messages: [message(1), message(2), message(3)] }),
    );

    expect(service.request.mock.calls).toEqual([
      [9, [1, 2]],
      [9, [3]],
    ]);
    expect(store.getState().autoTranslate.pending).toEqual({ 1: true, 2: true, 3: true });
  });

  it('does nothing while off', async () => {
    const store = build();
    await store.dispatch(autoTranslateMessages({ conversationId: 9, messages: [message(1)] }));
    expect(service.request).not.toHaveBeenCalled();
  });

  it('stops until the next launch on 403, quietly', async () => {
    const store = build();
    service.fetchAccount.mockResolvedValueOnce(ON);
    await store.dispatch(loadAutoTranslate(1));
    service.request.mockRejectedValueOnce({ response: { status: 403, data: { error: 'off' } } });

    await store.dispatch(autoTranslateMessages({ conversationId: 9, messages: [message(1)] }));
    await store.dispatch(autoTranslateMessages({ conversationId: 9, messages: [message(2)] }));

    expect(service.request).toHaveBeenCalledTimes(1);
    expect(store.getState().autoTranslate).toMatchObject({ stopped: true, pending: {} });
    expect(showToast).not.toHaveBeenCalled();
  });

  it('shows another error once, with the server message', async () => {
    const store = build();
    service.fetchAccount.mockResolvedValueOnce(ON);
    await store.dispatch(loadAutoTranslate(1));
    service.request.mockRejectedValue({
      response: { status: 422, data: { error: 'ยังไม่ได้ตั้งค่า AI' } },
    });

    await store.dispatch(autoTranslateMessages({ conversationId: 9, messages: [message(1)] }));
    await store.dispatch(autoTranslateMessages({ conversationId: 9, messages: [message(2)] }));

    expect(showToast).toHaveBeenCalledTimes(1);
    expect(showToast).toHaveBeenCalledWith({ message: 'ยังไม่ได้ตั้งค่า AI' });
    expect(store.getState().autoTranslate.pending).toEqual({});
  });
});
