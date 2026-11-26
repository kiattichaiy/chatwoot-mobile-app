// SmartBiz: channel chips above the conversation list (custom/docs/specs/mobile-chat-parity.md §3.1).
// One chip per channel the agent's inboxes use; hidden when they use only one.
import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Icon } from '@/components-next/common';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import { getChannelIcon, useHaptic } from '@/utils';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { replaceFilters, selectFilters } from '@/store/conversation/conversationFilterSlice';
import {
  channelsOfInboxes,
  chooseChannel,
  inboxesOfChannel,
  type ChannelFilter,
} from '@/utils/channelFilter';

export const channelLabel = (channel: string) =>
  i18n.t(`FILTER.CHANNELS.${(channel || 'all').toUpperCase()}`);

export const ChannelChips = () => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const haptic = useHaptic();
  const inboxes = useAppSelector(selectAllInboxes);
  const filters = useAppSelector(selectFilters);
  const channels = useMemo(() => channelsOfInboxes(inboxes), [inboxes]);
  const selected = filters.channel || 'all';

  if (channels.length < 2) return null;

  const choose = (channel: ChannelFilter) => {
    haptic?.();
    const next = chooseChannel(filters, channel, inboxes);
    if (next !== filters) dispatch(replaceFilters(next));
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={tailwind.style('px-3 pt-1.5 pb-2')}
      testID="channel-chips">
      {(['all', ...channels] as ChannelFilter[]).map(channel => {
        const active = channel === selected;
        const sample = channel === 'all' ? null : inboxesOfChannel(inboxes, channel)[0];
        return (
          <Pressable
            key={channel}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            testID={`channel-chip-${channel}`}
            onPress={() => choose(channel)}
            style={tailwind.style(
              'mr-2 px-3 py-[7px] rounded-full border flex flex-row items-center',
              active ? 'bg-blue-700 border-blue-700' : 'bg-white border-gray-300',
            )}>
            {sample ? (
              <View style={tailwind.style('mr-1.5')}>
                <Icon icon={getChannelIcon(sample.channelType, sample.medium, '')} size={14} />
              </View>
            ) : null}
            <Text
              style={tailwind.style(
                'text-sm font-inter-medium-24 leading-[16px]',
                active ? 'text-white' : 'text-gray-950',
              )}>
              {channelLabel(channel)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};
