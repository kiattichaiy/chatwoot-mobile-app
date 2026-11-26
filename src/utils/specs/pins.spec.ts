import type { RootState } from '@/store';
import type { Conversation } from '@/types';
import { getFilteredConversations } from '@/store/conversation/conversationSelectors';
import { defaultFilterState } from '@/store/conversation/conversationFilterSlice';
import { conversation } from '@/store/conversation/specs/conversationMockData';
import { pinRank, pinUpdateFromEvent } from '../pins';

// SmartBiz: pinned chats (custom/docs/specs/mobile-chat-parity.md §3.2, conversation-pins.md "List order").
const pinned = (id: number, lastActivityAt: number, pins: Partial<Conversation> = {}) =>
  ({ ...conversation, id, lastActivityAt, teamPin: null, myPin: null, ...pins }) as Conversation;

const teamPin = { pinnedBy: { id: 1, name: 'cs' }, pinnedAt: 1 };
const myPin = { pinnedAt: 1 };

describe('pins', () => {
  it('ranks team pins, then my pins, then the rest', () => {
    expect(pinRank(pinned(1, 1, { teamPin, myPin }))).toBe(0);
    expect(pinRank(pinned(2, 1, { myPin }))).toBe(1);
    expect(pinRank(pinned(3, 1))).toBe(2);
    expect(pinRank({ ...conversation, id: 4 } as Conversation)).toBe(2);
  });

  it('keeps pinned chats on top of the list after a newer chat arrives', () => {
    const chats = [
      pinned(1, 100),
      pinned(2, 10, { myPin }),
      pinned(3, 5, { teamPin }),
      pinned(4, 50, { myPin }),
    ];
    const state = {
      conversations: {
        ids: chats.map(chat => chat.id),
        entities: Object.fromEntries(chats.map(chat => [chat.id, chat])),
      },
    } as unknown as RootState;
    const filters = { ...defaultFilterState, assignee_type: 'all' };

    expect(getFilteredConversations(state, filters, 0).map(chat => chat.id)).toEqual([3, 4, 2, 1]);
  });

  it('reads a team pin change pushed by the server', () => {
    expect(
      pinUpdateFromEvent({ id: 7, team_pin: { pinned_by: { id: 2, name: 'cs' }, pinned_at: 5 } }),
    ).toEqual({ conversationId: 7, teamPin: { pinnedBy: { id: 2, name: 'cs' }, pinnedAt: 5 } });
    expect(pinUpdateFromEvent({ id: 7, team_pin: null })).toEqual({
      conversationId: 7,
      teamPin: null,
    });
  });
});
