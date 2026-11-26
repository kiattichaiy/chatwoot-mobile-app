// SmartBiz: the upload limit of the open conversation, by file type (mobile-chat-parity.md §3.6).
import { useCallback } from 'react';

import { useChatWindowContext } from '@/context';
import { useAppSelector } from '@/hooks';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectIsPrivateMessage } from '@/store/conversation/sendMessageSlice';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { maxUploadSizeFor } from '@/utils/fileUploadLimits';

export const useUploadLimit = () => {
  const { conversationId } = useChatWindowContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const inboxId = conversation?.inboxId;
  const inbox = useAppSelector(state => (inboxId ? selectInboxById(state, inboxId) : undefined));
  const isPrivate = useAppSelector(selectIsPrivateMessage);
  const conversationType = conversation?.additionalAttributes?.type;

  return useCallback(
    (mime?: string) => maxUploadSizeFor({ inbox, mime, isPrivate, conversationType }),
    [inbox, isPrivate, conversationType],
  );
};
