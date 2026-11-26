import { conversationActions } from '../conversationActions';
import { ConversationService } from '../conversationService';
import { MESSAGE_STATUS } from '@/constants';
import type { Message } from '@/types';

jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
}));

jest.mock('@/i18n', () => ({
  t: (key: string) => key,
}));

jest.mock('../conversationService', () => ({
  ConversationService: {
    retryMessage: jest.fn(),
    sendMessage: jest.fn(),
    pinConversation: jest.fn(),
    unpinConversation: jest.fn(),
    setAiMode: jest.fn(),
  },
}));

const runThunk = async (message: Message) => {
  const dispatch = jest.fn();
  const thunk = conversationActions.retryMessage(message);
  await thunk(dispatch, () => ({}), undefined);
  return dispatch;
};

const addOrUpdateMessagePayloads = (dispatch: jest.Mock) =>
  dispatch.mock.calls
    .map(([action]) => action)
    .filter(action => action?.type === 'conversation/addOrUpdateMessage')
    .map(action => action.payload);

const failedMessage = (overrides: Partial<Message> = {}): Message =>
  ({
    id: 12,
    conversationId: 1,
    content: 'Hello',
    attachments: [],
    private: false,
    echoId: 'abcd1234',
    message: 'Hello',
    status: MESSAGE_STATUS.FAILED,
    contentAttributes: null,
    ...overrides,
  }) as unknown as Message;

describe('conversationActions.retryMessage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses the retry endpoint when the message failed with an external error', async () => {
    // The retry endpoint renders the same message partial as create, so the response carries the
    // id and conversation_id needed to move the message out of the progress state
    (ConversationService.retryMessage as jest.Mock).mockResolvedValueOnce({
      id: 12,
      conversation_id: 1,
      content: 'Hello',
      content_attributes: {},
    });

    const message = failedMessage({
      contentAttributes: { externalError: 'Recipient unreachable' },
    } as Partial<Message>);
    const dispatch = await runThunk(message);

    expect(ConversationService.retryMessage).toHaveBeenCalledWith({
      conversationId: 1,
      messageId: 12,
    });
    expect(ConversationService.sendMessage).not.toHaveBeenCalled();

    const payloads = addOrUpdateMessagePayloads(dispatch);
    expect(payloads[0].status).toBe(MESSAGE_STATUS.PROGRESS);
    // Without a conversationId and id the reducer cannot place the message and the bubble would be
    // left stuck showing as sending
    expect(payloads[1]).toEqual(
      expect.objectContaining({
        id: 12,
        conversationId: 1,
        status: MESSAGE_STATUS.SENT,
      }),
    );
  });

  it('creates the message again when it never reached the server', async () => {
    (ConversationService.sendMessage as jest.Mock).mockResolvedValueOnce({
      id: 13,
      conversation_id: 1,
      content: 'Hello',
      echo_id: 'abcd1234',
    });

    const dispatch = await runThunk(failedMessage());

    expect(ConversationService.retryMessage).not.toHaveBeenCalled();
    expect(ConversationService.sendMessage).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ content: 'Hello', echo_id: 'abcd1234' }),
      { headers: { 'Content-Type': 'application/json' } },
    );

    const payloads = addOrUpdateMessagePayloads(dispatch);
    expect(payloads[0].status).toBe(MESSAGE_STATUS.PROGRESS);
    expect(payloads[1].status).toBe(MESSAGE_STATUS.SENT);
  });

  it('puts the message back into a failed state when the retry fails', async () => {
    (ConversationService.sendMessage as jest.Mock).mockRejectedValueOnce({
      response: { data: { errors: ['Network unreachable'] } },
    });

    const dispatch = await runThunk(failedMessage());

    const payloads = addOrUpdateMessagePayloads(dispatch);
    expect(payloads[0].status).toBe(MESSAGE_STATUS.PROGRESS);
    expect(payloads[1]).toEqual(
      expect.objectContaining({
        status: MESSAGE_STATUS.FAILED,
        meta: { error: 'Network unreachable' },
      }),
    );
  });
});

// SmartBiz: pins (custom/docs/specs/mobile-chat-parity.md §3.2).
describe('togglePin', () => {
  const run = async (payload: {
    conversationId: number;
    scope: 'me' | 'team';
    pinned: boolean;
  }) => {
    const dispatch = jest.fn();
    const result = await conversationActions.togglePin(payload)(dispatch, () => ({}), undefined);
    return { dispatch, result };
  };
  const pinsSet = (dispatch: jest.Mock) =>
    dispatch.mock.calls
      .map(([action]) => action)
      .filter(action => action?.type === 'conversations/togglePin/fulfilled')
      .map(action => action.payload);

  it('pins for me and shows it at once', async () => {
    (ConversationService.pinConversation as jest.Mock).mockResolvedValueOnce({
      teamPin: null,
      myPin: { pinnedAt: 5 },
    });
    const { dispatch } = await run({ conversationId: 4, scope: 'me', pinned: true });

    expect(ConversationService.pinConversation).toHaveBeenCalledWith(4, 'me');
    expect(pinsSet(dispatch)).toEqual([
      { conversationId: 4, teamPin: null, myPin: { pinnedAt: 5 } },
    ]);
  });

  it('removes a team pin', async () => {
    (ConversationService.unpinConversation as jest.Mock).mockResolvedValueOnce({
      teamPin: null,
      myPin: { pinnedAt: 5 },
    });
    const { dispatch } = await run({ conversationId: 4, scope: 'team', pinned: false });

    expect(ConversationService.unpinConversation).toHaveBeenCalledWith(4, 'team');
    expect(pinsSet(dispatch)).toEqual([
      { conversationId: 4, teamPin: null, myPin: { pinnedAt: 5 } },
    ]);
  });

  it('returns the server message when the pin is refused', async () => {
    (ConversationService.pinConversation as jest.Mock).mockRejectedValueOnce({
      response: { data: { error: 'ปักหมุดได้สูงสุด 100 รายการ' } },
    });
    const { dispatch, result } = await run({ conversationId: 4, scope: 'team', pinned: true });

    expect(pinsSet(dispatch)).toEqual([]);
    expect(result.payload).toEqual({ error: 'ปักหมุดได้สูงสุด 100 รายการ' });
  });
});

// SmartBiz: AI / staff mode (custom/docs/specs/mobile-chat-parity.md §3.3).
describe('setAiMode', () => {
  const run = (payload: { conversationId: number; mode: 'ai' | 'staff' }) =>
    conversationActions.setAiMode(payload)(jest.fn(), () => ({}), undefined);

  it('returns the mode the server answered with', async () => {
    (ConversationService.setAiMode as jest.Mock).mockResolvedValueOnce({
      aiMode: 'staff',
      status: 'open',
    });
    const result = await run({ conversationId: 4, mode: 'staff' });

    expect(ConversationService.setAiMode).toHaveBeenCalledWith(4, 'staff');
    expect(result.payload).toEqual({ conversationId: 4, aiMode: 'staff', status: 'open' });
  });

  it('returns the server message when the AI cannot take the chat', async () => {
    (ConversationService.setAiMode as jest.Mock).mockRejectedValueOnce({
      response: { data: { error: 'AI ยังตอบแชทนี้ไม่ได้' } },
    });
    const result = await run({ conversationId: 4, mode: 'ai' });

    expect(result.type).toBe('conversations/setAiMode/rejected');
    expect(result.payload).toEqual({ error: 'AI ยังตอบแชทนี้ไม่ได้' });
  });
});
