// SmartBiz: LINE's bot stickers (custom/docs/specs/mobile-chat-parity.md §3.4.2, line-stickers.md §3).
// lineStickerPackages.json is a copy of the web's lineStickers.json; the server refuses any other sticker.
import { INBOX_TYPES } from '@/constants';
import type { SendMessagePayload } from '@/store/conversation/conversationTypes';
import type { Inbox } from '@/types/Inbox';
import PACKAGES from './lineStickerPackages.json';

export type StickerPackage = { id: string; first: number; count: number; name: string };
export type Sticker = { packageId: string; stickerId: string };

export const STICKER_PACKAGES: StickerPackage[] = PACKAGES;

// LINE conversations, public reply mode only (private notes cannot carry a sticker).
export const lineStickersAvailable = (inbox: Inbox | undefined, isPrivate: boolean) =>
  inbox?.channelType === INBOX_TYPES.LINE && !isPrivate;

export const stickerIds = (pkg: StickerPackage) =>
  Array.from({ length: pkg.count }, (_, index) => String(pkg.first + index));

// Images stay on LINE's CDN, as for stickers customers send.
export const stickerImageUrl = (stickerId: string) =>
  `https://stickershop.line-scdn.net/stickershop/v1/sticker/${stickerId}/android/sticker.png`;

// A public reply carrying the sticker; the server sets the content type and content again.
export const stickerMessage = ({
  conversationId,
  sender,
  sticker,
  inReplyTo,
}: {
  conversationId: number;
  sender: SendMessagePayload['sender'];
  sticker: Sticker;
  inReplyTo?: number | null;
}): SendMessagePayload => ({
  conversationId,
  private: false,
  sender,
  message: `![sticker-${sticker.stickerId}](${stickerImageUrl(sticker.stickerId)})`,
  contentAttributes: {
    line_sticker: { package_id: sticker.packageId, sticker_id: sticker.stickerId },
    ...(inReplyTo ? { inReplyTo } : {}),
  },
});
