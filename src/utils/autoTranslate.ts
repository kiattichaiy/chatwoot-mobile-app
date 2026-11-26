// SmartBiz: auto-translate of customer messages, the web's rules (custom/docs/specs/mobile-chat-parity.md §3.7,
// message-auto-translate.md §4-5, web getters#getAutoTranslate and helpers#isTranslatable).
import { MESSAGE_TYPES, SENDER_TYPES } from '@/constants';
import type { Message } from '@/types';

export const MAX_IDS_PER_CALL = 200;

export type AccountTranslateConfig = {
  features?: Record<string, boolean>;
  settings?: { auto_translate?: unknown; translation_provider?: string } | null;
};

export const usesGoogle = (account: AccountTranslateConfig) =>
  account.settings?.translation_provider === 'google_translate';

export const autoTranslateEnabled = (account: AccountTranslateConfig, googleConnected: boolean) => {
  const providerUsable = usesGoogle(account) ? googleConnected : !!account.features?.captain_tasks;
  return (
    !!account.features?.auto_translate &&
    account.settings?.auto_translate === true &&
    providerUsable
  );
};

const BOT_SENDERS = [SENDER_TYPES.AGENT_BOT, SENDER_TYPES.CAPTAIN_ASSISTANT];
const TRANSLATABLE_CONTENT_TYPES = ['text', 'incoming_email'];

// A customer message, or a bot reply written in the customer's language; only text, saved on the server.
export const isTranslatable = (message: Message) => {
  const senderType = (message.sender as { type?: string } | null | undefined)?.type;
  const contactSide =
    message.messageType === MESSAGE_TYPES.INCOMING ||
    (!!senderType && BOT_SENDERS.includes(senderType));
  const attributes = message.contentAttributes;
  return (
    typeof message.id === 'number' &&
    contactSide &&
    !message.private &&
    TRANSLATABLE_CONTENT_TYPES.includes(message.contentType) &&
    !!message.content &&
    !attributes?.deleted &&
    !attributes?.email?.htmlContent?.full
  );
};

export const languageCode = (locale: string) => locale.split(/[-_]/)[0];

// Ids to send, in calls of at most 200; each id is asked for once per app session.
export const idsToTranslate = (
  messages: Message[],
  locale: string,
  attempted: Record<number, boolean>,
): number[][] => {
  const ids = messages
    .filter(
      message =>
        isTranslatable(message) &&
        !message.contentAttributes?.translations?.[locale] &&
        !(message.contentAttributes as { translationFailed?: boolean } | undefined)
          ?.translationFailed &&
        !attempted[message.id],
    )
    .map(message => message.id);
  const batches: number[][] = [];
  for (let start = 0; start < ids.length; start += MAX_IDS_PER_CALL) {
    batches.push(ids.slice(start, start + MAX_IDS_PER_CALL));
  }
  return batches;
};
