import type { Inbox } from '@/types/Inbox';
import { inboxSupportsReplyTo } from '../inboxUtils';

// SmartBiz: LINE quote reply (custom/docs/specs/mobile-chat-parity.md §3.4.1).
const inbox = (channelType: string) => ({ id: 1, channelType }) as unknown as Inbox;

describe('inboxSupportsReplyTo', () => {
  it('lets agents reply to customer messages and their own in LINE', () => {
    expect(inboxSupportsReplyTo(inbox('Channel::Line'))).toEqual({
      incoming: true,
      outgoing: true,
    });
  });

  it('keeps Facebook to customer messages only and email without reply-to', () => {
    expect(inboxSupportsReplyTo(inbox('Channel::FacebookPage'))).toEqual({
      incoming: true,
      outgoing: false,
    });
    expect(inboxSupportsReplyTo(inbox('Channel::Email'))).toEqual({
      incoming: false,
      outgoing: false,
    });
  });
});
