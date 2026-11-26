// SmartBiz: LINE sticker display and group banner (custom/docs/specs/mobile-chat-parity.md §3.4.3-4).
import { MESSAGE_TYPES } from '@/constants';
import i18n from '@/i18n';
import type { Message } from '@/types';

const MARKDOWN_IMAGE = /!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/;

type Attributes = { lineSticker?: unknown; line_sticker?: unknown; lineChat?: unknown } | undefined;

// A sticker is stored as a markdown image (content_type sticker); our own sticker still being sent
// carries line_sticker until the server answers.
export const stickerUrlOf = (message: Message): string | null => {
  const attributes = message.contentAttributes as Attributes;
  const isSticker =
    (message.contentType as string) === 'sticker' ||
    !!attributes?.lineSticker ||
    !!attributes?.line_sticker;
  if (!isSticker) return null;
  return message.content?.match(MARKDOWN_IMAGE)?.[1] ?? null;
};

// A customer's message written in a LINE group or room; the answer goes to their 1:1 chat.
export const lineChatOf = (message: Message): 'group' | 'room' | null => {
  if (message.messageType !== MESSAGE_TYPES.INCOMING || message.private) return null;
  const chat = (message.contentAttributes as Attributes)?.lineChat;
  return chat === 'group' || chat === 'room' ? chat : null;
};

// What a quote of the message shows: a sticker reads "สติกเกอร์" rather than its markdown image.
export const quoteTextOf = (message: Message): string | null =>
  stickerUrlOf(message) ? i18n.t('CONVERSATION.LINE.STICKER') : message.content || null;
