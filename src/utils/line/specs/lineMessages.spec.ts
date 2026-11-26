import type { Message } from '@/types';
import { MESSAGE_TYPES } from '@/constants';

jest.mock('@/i18n', () => ({ t: (key: string) => key }));
import { lineChatOf, quoteTextOf, stickerUrlOf } from '../lineMessages';
import { stickerImageUrl } from '../lineStickers';

// SmartBiz: LINE sticker display and group banner (custom/docs/specs/mobile-chat-parity.md §3.4.3-4).
const message = (fields: Record<string, unknown>) =>
  ({
    id: 1,
    messageType: MESSAGE_TYPES.INCOMING,
    private: false,
    content: '',
    ...fields,
  }) as unknown as Message;
const url = stickerImageUrl('1988');

describe('stickerUrlOf', () => {
  it('reads the image of a sticker message, a customer one or ours', () => {
    expect(
      stickerUrlOf(message({ contentType: 'sticker', content: `![sticker-1988](${url})` })),
    ).toBe(url);
  });

  it('reads it from our sticker still being sent', () => {
    const pending = message({
      messageType: MESSAGE_TYPES.OUTGOING,
      content: `![sticker-1988](${url})`,
      contentAttributes: { line_sticker: { package_id: '446', sticker_id: '1988' } },
    });
    expect(stickerUrlOf(pending)).toBe(url);
  });

  it('leaves other messages alone', () => {
    expect(stickerUrlOf(message({ content: `![a](${url})` }))).toBeNull();
    expect(stickerUrlOf(message({ contentType: 'sticker', content: 'no image' }))).toBeNull();
  });
});

describe('lineChatOf', () => {
  it('tells a customer message written in a LINE group or room', () => {
    expect(lineChatOf(message({ contentAttributes: { lineChat: 'group' } }))).toBe('group');
    expect(lineChatOf(message({ contentAttributes: { lineChat: 'room' } }))).toBe('room');
  });

  it('is nothing for 1:1 chats, our messages and notes', () => {
    expect(lineChatOf(message({ contentAttributes: { lineChat: 'user' } }))).toBeNull();
    expect(lineChatOf(message({}))).toBeNull();
    expect(
      lineChatOf(
        message({ messageType: MESSAGE_TYPES.OUTGOING, contentAttributes: { lineChat: 'group' } }),
      ),
    ).toBeNull();
    expect(
      lineChatOf(message({ private: true, contentAttributes: { lineChat: 'group' } })),
    ).toBeNull();
  });
});

describe('quoteTextOf', () => {
  it('quotes a sticker as "sticker" and other messages by their text', () => {
    expect(
      quoteTextOf(message({ contentType: 'sticker', content: `![sticker-1988](${url})` })),
    ).toBe('CONVERSATION.LINE.STICKER');
    expect(quoteTextOf(message({ content: 'สวัสดี' }))).toBe('สวัสดี');
    expect(quoteTextOf(message({ content: null }))).toBeNull();
  });
});
