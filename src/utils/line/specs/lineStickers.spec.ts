import { buildCreatePayload, createPendingMessage } from '@/utils/messageUtils';
import type { Inbox } from '@/types/Inbox';
import {
  lineStickersAvailable,
  STICKER_PACKAGES,
  stickerIds,
  stickerImageUrl,
  stickerMessage,
} from '../lineStickers';

// SmartBiz: LINE stickers (custom/docs/specs/mobile-chat-parity.md §3.4.2, line-stickers.md).
describe('lineStickers', () => {
  it('is the web list: 15 packages, 456 stickers', () => {
    expect(STICKER_PACKAGES).toHaveLength(15);
    expect(STICKER_PACKAGES.reduce((sum, pkg) => sum + pkg.count, 0)).toBe(456);
  });

  it('lists the sticker ids of a package from its first id', () => {
    const ids = stickerIds({ id: '446', first: 1988, count: 40, name: 'Moon' });
    expect(ids).toHaveLength(40);
    expect(ids[0]).toBe('1988');
    expect(ids[39]).toBe('2027');
  });

  it("shows images from LINE's CDN", () => {
    expect(stickerImageUrl('1988')).toBe(
      'https://stickershop.line-scdn.net/stickershop/v1/sticker/1988/android/sticker.png',
    );
  });

  it('sends a public message with the sticker image and its ids, as a reply when one is picked', () => {
    const sender = { id: 3 };
    const sticker = { packageId: '446', stickerId: '1988' };

    expect(stickerMessage({ conversationId: 9, sender, sticker, inReplyTo: 55 })).toEqual({
      conversationId: 9,
      private: false,
      sender,
      message: `![sticker-1988](${stickerImageUrl('1988')})`,
      contentAttributes: { line_sticker: { package_id: '446', sticker_id: '1988' }, inReplyTo: 55 },
    });
    expect(stickerMessage({ conversationId: 9, sender, sticker }).contentAttributes).toEqual({
      line_sticker: { package_id: '446', sticker_id: '1988' },
    });
  });

  it('reaches the server as content_attributes.line_sticker with in_reply_to', () => {
    const message = stickerMessage({
      conversationId: 9,
      sender: { id: 3 },
      sticker: { packageId: '446', stickerId: '1988' },
      inReplyTo: 55,
    });
    expect(buildCreatePayload(createPendingMessage(message))).toMatchObject({
      content: `![sticker-1988](${stickerImageUrl('1988')})`,
      private: false,
      content_attributes: {
        line_sticker: { package_id: '446', sticker_id: '1988' },
        in_reply_to: 55,
      },
    });
  });

  it('is offered in LINE conversations in reply mode only', () => {
    const inbox = (channelType: string) => ({ id: 1, channelType }) as unknown as Inbox;
    expect(lineStickersAvailable(inbox('Channel::Line'), false)).toBe(true);
    expect(lineStickersAvailable(inbox('Channel::Line'), true)).toBe(false);
    expect(lineStickersAvailable(inbox('Channel::FacebookPage'), false)).toBe(false);
    expect(lineStickersAvailable(undefined, false)).toBe(false);
  });
});
