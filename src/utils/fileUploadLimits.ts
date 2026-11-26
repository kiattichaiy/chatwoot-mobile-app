// SmartBiz: upload limits as on the web (custom/docs/specs/mobile-chat-parity.md §3.6,
// large-attachments.md, web FileHelper#getMaxUploadSize and fileUploadMixin#maxSizeFor).
import { getMaxUploadSizeByChannel } from '@chatwoot/utils';

import { INBOX_TYPES, MAXIMUM_FILE_UPLOAD_SIZE } from '@/constants';
import type { Inbox } from '@/types/Inbox';
import { findFileSize } from '@/utils/fileUtils';

// What @chatwoot/utils returns for "no channel cap".
const NO_CHANNEL_CAP = 40;

type UploadTarget = {
  inbox: Inbox | undefined;
  mime?: string;
  isPrivate?: boolean;
  conversationType?: string;
};

export const maxUploadSizeFor = ({ inbox, mime, isPrivate, conversationType }: UploadTarget) => {
  const channelType = inbox?.channelType;
  if (isPrivate || !channelType || channelType === INBOX_TYPES.WEB) return MAXIMUM_FILE_UPLOAD_SIZE;
  // Messenger sends non-image files over 25 MB as a download card; Instagram chats of a Page keep their limits.
  const onMessenger =
    channelType === INBOX_TYPES.FB && conversationType !== 'instagram_direct_message';
  if (onMessenger && !mime?.startsWith('image/')) return MAXIMUM_FILE_UPLOAD_SIZE;

  const channelLimit = getMaxUploadSizeByChannel({
    channelType: channelType as NonNullable<
      Parameters<typeof getMaxUploadSizeByChannel>[0]
    >['channelType'],
    medium: inbox?.medium ?? undefined,
    mime,
  });
  if (channelLimit === NO_CHANNEL_CAP) return MAXIMUM_FILE_UPLOAD_SIZE;
  return Math.min(channelLimit, MAXIMUM_FILE_UPLOAD_SIZE);
};

// The limit in MB that refuses the file, or null when it can be attached.
export const checkUploadSize = (
  file: { fileSize?: number; type?: string },
  maxSizeFor: (mime?: string) => number,
): number | null => {
  const limit = maxSizeFor(file.type);
  if (file.fileSize === undefined) return limit;
  return findFileSize(file.fileSize) <= limit ? null : limit;
};
