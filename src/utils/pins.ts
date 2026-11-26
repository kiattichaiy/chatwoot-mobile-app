// SmartBiz: pinned chats (custom/docs/specs/mobile-chat-parity.md §3.2, conversation-pins.md "List order").
// Team pins first, then my pins, then the rest; each group keeps the chosen sort.
import camelcaseKeys from 'camelcase-keys';
import type { Conversation } from '@/types';

export type PinScope = 'me' | 'team';

export const pinRank = (conversation: Pick<Conversation, 'teamPin' | 'myPin'>) => {
  if (conversation.teamPin) return 0;
  if (conversation.myPin) return 1;
  return 2;
};

export type PinUpdate = {
  conversationId: number;
  teamPin?: Conversation['teamPin'];
  myPin?: Conversation['myPin'];
};

export type PinsReply = Pick<Conversation, 'teamPin' | 'myPin'>;

const camelPin = <T>(pin: object | null | undefined) =>
  pin ? (camelcaseKeys(pin as Record<string, unknown>, { deep: true }) as unknown as T) : null;

// POST/DELETE conversations/:id/pin answer with both pins as they are now.
export type PinsBody = { team_pin?: object | null; my_pin?: object | null };

export const pinsFromReply = (data: PinsBody): PinsReply => ({
  teamPin: camelPin<Conversation['teamPin']>(data.team_pin),
  myPin: camelPin<Conversation['myPin']>(data.my_pin),
});

// conversation.pin_updated carries the team pin only (my pin is private to its owner).
export const pinUpdateFromEvent = (data: { id: number; team_pin?: object | null }): PinUpdate => ({
  conversationId: data.id,
  teamPin: camelPin<Conversation['teamPin']>(data.team_pin),
});
