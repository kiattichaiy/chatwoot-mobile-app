// SmartBiz: channel chips of the conversation list (custom/docs/specs/mobile-chat-parity.md §3.1).
// A channel groups the agent's inboxes; the list then asks for all of their ids (inbox_id[]).
import type { Inbox } from '@/types/Inbox';
import { defaultFilterState, type FilterState } from '@/store/conversation/conversationFilterSlice';

export const CHANNELS = [
  'line',
  'facebook',
  'instagram',
  'whatsapp',
  'tiktok',
  'telegram',
  'web',
  'email',
  'sms',
  'api',
  'other',
] as const;

export type ChannelKey = (typeof CHANNELS)[number];
export type ChannelFilter = ChannelKey | 'all';

const CHANNEL_BY_TYPE: Record<string, ChannelKey> = {
  'Channel::Line': 'line',
  'Channel::FacebookPage': 'facebook',
  'Channel::Instagram': 'instagram',
  'Channel::Whatsapp': 'whatsapp',
  'Channel::Tiktok': 'tiktok',
  'Channel::Telegram': 'telegram',
  'Channel::WebWidget': 'web',
  'Channel::Email': 'email',
  'Channel::Sms': 'sms',
  'Channel::Api': 'api',
};

export const channelOfInbox = (inbox: Pick<Inbox, 'channelType' | 'medium'>): ChannelKey => {
  if (inbox.channelType === 'Channel::TwilioSms') {
    return inbox.medium === 'whatsapp' ? 'whatsapp' : 'sms';
  }
  return CHANNEL_BY_TYPE[inbox.channelType] ?? 'other';
};

export const channelsOfInboxes = (inboxes: Inbox[]): ChannelKey[] => {
  const used = new Set(inboxes.map(channelOfInbox));
  return CHANNELS.filter(channel => used.has(channel));
};

export const inboxesOfChannel = (inboxes: Inbox[], channel: string | undefined) =>
  !channel || channel === 'all'
    ? inboxes
    : inboxes.filter(inbox => channelOfInbox(inbox) === channel);

/** The inbox ids the list asks for, or null for every inbox. Filters saved by 1.10.0 have no channel. */
export const inboxIdsForFilter = (filters: FilterState, inboxes: Inbox[]): number[] | null => {
  if (filters.inbox_id && filters.inbox_id !== '0') return [Number(filters.inbox_id)];
  if (!filters.channel || filters.channel === 'all') return null;
  return inboxesOfChannel(inboxes, filters.channel).map(inbox => inbox.id);
};

/**
 * Drops a channel the agent no longer has and an inbox that is gone or outside the channel.
 * Returns the same object when nothing changes; leaves filters alone until the inboxes are loaded.
 */
export const normalizeChannelFilters = (filters: FilterState, inboxes: Inbox[]): FilterState => {
  if (!inboxes.length) return filters;
  const channel = filters.channel || 'all';
  const channelKept =
    channel === 'all' || channelsOfInboxes(inboxes).includes(channel as ChannelKey);
  const nextChannel = channelKept ? channel : 'all';
  const inChannel = inboxesOfChannel(inboxes, nextChannel);
  const inboxKept =
    !filters.inbox_id ||
    filters.inbox_id === '0' ||
    inChannel.some(inbox => inbox.id === Number(filters.inbox_id));
  if (channelKept && inboxKept && filters.channel === channel) return filters;
  return { ...filters, channel: nextChannel, inbox_id: inboxKept ? filters.inbox_id : '0' };
};

// Choosing the channel already selected keeps the same filters, so the list is not cleared and reloaded.
export const chooseChannel = (filters: FilterState, channel: ChannelFilter, inboxes: Inbox[]) =>
  normalizeChannelFilters(filters.channel === channel ? filters : { ...filters, channel }, inboxes);

/** How many filters differ from the defaults; filters saved by 1.10.0 have no channel (= all). */
export const filtersAppliedCount = (filters: FilterState) =>
  (Object.keys(defaultFilterState) as (keyof FilterState)[]).filter(
    key => (filters[key] ?? defaultFilterState[key]) !== defaultFilterState[key],
  ).length;
