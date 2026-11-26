import type { Inbox } from '@/types/Inbox';
import { defaultFilterState } from '@/store/conversation/conversationFilterSlice';
import {
  channelOfInbox,
  channelsOfInboxes,
  chooseChannel,
  filtersAppliedCount,
  inboxIdsForFilter,
  inboxesOfChannel,
  normalizeChannelFilters,
} from '../channelFilter';

// SmartBiz: channel chips of the conversation list (custom/docs/specs/mobile-chat-parity.md §3.1).
const inbox = (id: number, channelType: string, medium = '') =>
  ({ id, name: `Inbox ${id}`, channelType, medium }) as unknown as Inbox;

const inboxes = [
  inbox(1, 'Channel::Line'),
  inbox(2, 'Channel::FacebookPage'),
  inbox(3, 'Channel::Line'),
  inbox(4, 'Channel::TwilioSms', 'whatsapp'),
  inbox(5, 'Channel::TwilioSms', 'sms'),
  inbox(6, 'Channel::Whatever'),
];

describe('channelFilter', () => {
  it('names the channel of an inbox, Twilio by its medium', () => {
    expect(inboxes.map(channelOfInbox)).toEqual([
      'line',
      'facebook',
      'line',
      'whatsapp',
      'sms',
      'other',
    ]);
  });

  it('lists the channels in the fixed order, once each', () => {
    expect(channelsOfInboxes(inboxes)).toEqual(['line', 'facebook', 'whatsapp', 'sms', 'other']);
  });

  it('turns the filters into the inbox ids to ask for', () => {
    expect(inboxIdsForFilter(defaultFilterState, inboxes)).toBeNull();
    expect(inboxIdsForFilter({ ...defaultFilterState, channel: 'line' }, inboxes)).toEqual([1, 3]);
    expect(
      inboxIdsForFilter({ ...defaultFilterState, channel: 'line', inbox_id: '3' }, inboxes),
    ).toEqual([3]);
    expect(inboxIdsForFilter({ ...defaultFilterState, inbox_id: '2' }, inboxes)).toEqual([2]);
  });

  it('treats filters saved by 1.10.0 (no channel) as all channels', () => {
    const saved = { assignee_type: 'me', status: 'open', sort_by: 'latest', inbox_id: '0' };
    expect(inboxIdsForFilter(saved as typeof defaultFilterState, inboxes)).toBeNull();
  });

  it('lists the inboxes of a channel for the inbox filter', () => {
    expect(inboxesOfChannel(inboxes, 'line').map(item => item.id)).toEqual([1, 3]);
    expect(inboxesOfChannel(inboxes, 'all')).toHaveLength(6);
  });

  it('drops a channel or inbox the agent no longer has, and an inbox outside the channel', () => {
    expect(
      normalizeChannelFilters({ ...defaultFilterState, channel: 'instagram' }, inboxes),
    ).toEqual({ ...defaultFilterState, channel: 'all' });
    expect(
      normalizeChannelFilters({ ...defaultFilterState, channel: 'line', inbox_id: '2' }, inboxes),
    ).toEqual({ ...defaultFilterState, channel: 'line', inbox_id: '0' });
    expect(normalizeChannelFilters({ ...defaultFilterState, inbox_id: '99' }, inboxes)).toEqual(
      defaultFilterState,
    );
    const kept = { ...defaultFilterState, channel: 'line', inbox_id: '3' };
    expect(normalizeChannelFilters(kept, inboxes)).toBe(kept);
  });

  it('keeps filters untouched while the inboxes are not loaded yet', () => {
    const saved = { ...defaultFilterState, channel: 'line', inbox_id: '3' };
    expect(normalizeChannelFilters(saved, [])).toBe(saved);
  });

  it('chooses a channel and keeps a picked inbox only when it belongs to it', () => {
    const picked = { ...defaultFilterState, inbox_id: '3' };
    expect(chooseChannel(picked, 'line', inboxes)).toEqual({ ...picked, channel: 'line' });
    expect(chooseChannel(picked, 'facebook', inboxes)).toEqual({
      ...picked,
      channel: 'facebook',
      inbox_id: '0',
    });
    expect(chooseChannel(picked, 'all', inboxes)).toEqual({ ...picked, channel: 'all' });
  });

  it('keeps the same filters when the chosen channel is already selected, so the list is not reloaded', () => {
    const onLine = { ...defaultFilterState, channel: 'line', inbox_id: '1' };
    expect(chooseChannel(onLine, 'line', inboxes)).toBe(onLine);
    const onAll = { ...defaultFilterState, channel: 'all', inbox_id: '3' };
    expect(chooseChannel(onAll, 'all', inboxes)).toBe(onAll);
  });

  it('counts applied filters, a missing channel counting as all', () => {
    const saved = { assignee_type: 'me', status: 'open', sort_by: 'latest', inbox_id: '0' };
    expect(filtersAppliedCount(saved as typeof defaultFilterState)).toBe(0);
    expect(filtersAppliedCount({ ...defaultFilterState, channel: 'line', status: 'all' })).toBe(2);
  });
});
