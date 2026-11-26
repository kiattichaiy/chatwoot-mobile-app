import { configureStore } from '@reduxjs/toolkit';
import actionCableConnector from '@/utils/actionCable';
import reducer, { addConversation } from '@/store/conversation/conversationSlice';
import { conversation } from '@/store/conversation/specs/conversationMockData';

// SmartBiz: a team pin set or removed on the web shows without reloading
// (custom/docs/specs/mobile-chat-parity.md §3.2.4).
let mockStore: ReturnType<typeof build>;
jest.mock('@/store', () => ({
  get store() {
    return mockStore;
  },
}));
jest.mock('@/utils/baseActionCableConnector', () => ({
  __esModule: true,
  default: class {
    disconnect() {}
  },
}));
jest.mock('react-native-incall-manager', () => ({
  default: { setForceSpeakerphoneOn: jest.fn(), start: jest.fn(), stop: jest.fn() },
}));

const build = () => configureStore({ reducer: { conversations: reducer } });
const connect = () =>
  actionCableConnector.init({
    pubSubToken: 'test',
    webSocketUrl: 'wss://example.invalid',
    accountId: 1,
    userId: 1,
  });

test('conversation.pin_updated sets and clears the team pin, keeping my pin', () => {
  mockStore = build();
  mockStore.dispatch(
    addConversation({ ...conversation, id: 7, myPin: { pinnedAt: 1 }, teamPin: null }),
  );
  const connector = connect() as unknown as { events: Record<string, (data: unknown) => void> };

  connector.events['conversation.pin_updated']({
    id: 7,
    team_pin: { pinned_by: { id: 2, name: 'cs' }, pinned_at: 5 },
  });
  expect(mockStore.getState().conversations.entities[7]).toMatchObject({
    teamPin: { pinnedBy: { id: 2, name: 'cs' }, pinnedAt: 5 },
    myPin: { pinnedAt: 1 },
  });

  connector.events['conversation.pin_updated']({ id: 7, team_pin: null });
  expect(mockStore.getState().conversations.entities[7]?.teamPin).toBeNull();
});
