// SmartBiz: auto-translate in the open chat (custom/docs/specs/mobile-chat-parity.md §3.7.1-2): read the
// account's setup once per account, then ask for the customer messages that have no translation yet.
import { useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectCurrentUserAccountId } from '@/store/auth/authSelectors';
import { getMessagesByConversationId } from '@/store/conversation/conversationSelectors';
import {
  autoTranslateMessages,
  loadAutoTranslate,
  selectAutoTranslateEnabled,
} from './autoTranslateSlice';

export const useAutoTranslate = (conversationId: number) => {
  const dispatch = useAppDispatch();
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const loadedAccountId = useAppSelector(state => state.autoTranslate.accountId);
  const enabled = useAppSelector(selectAutoTranslateEnabled);
  const messages = useAppSelector(state => getMessagesByConversationId(state, { conversationId }));

  useEffect(() => {
    if (accountId && Number(accountId) !== loadedAccountId) {
      dispatch(loadAutoTranslate(Number(accountId)));
    }
  }, [accountId, loadedAccountId, dispatch]);

  useEffect(() => {
    if (enabled && messages.length > 0) {
      dispatch(autoTranslateMessages({ conversationId, messages }));
    }
  }, [enabled, messages, conversationId, dispatch]);
};
