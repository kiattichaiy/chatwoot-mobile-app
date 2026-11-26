import React from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { BottomSheetType, setBottomSheetState } from '@/store/conversation/conversationHeaderSlice';
import { selectFilters } from '@/store/conversation/conversationFilterSlice';
import { BaseFilterOption, FilterBar } from '@/components-next';
import { AssigneeOptions, StatusOptions, SortOptions } from '@/types/common/ConversationStatus';
import i18n from '@/i18n';
import { inboxesOfChannel } from '@/utils/channelFilter';
import { channelLabel } from './ChannelChips';

export const ConversationFilterOptions: BaseFilterOption[] = [
  {
    type: 'assignee_type',
    options: AssigneeOptions,
    defaultFilter: 'All',
  },
  {
    type: 'status',
    options: StatusOptions,
    defaultFilter: 'Open',
  },
  {
    type: 'sort_by',
    options: SortOptions,
    defaultFilter: 'Latest',
  },
];

export const ConversationFilterBar = () => {
  const dispatch = useAppDispatch();
  const inboxes = useAppSelector(selectAllInboxes);
  const selectedFilters = useAppSelector(selectFilters);

  // SmartBiz: the inbox filter offers only the chosen channel's inboxes (src/utils/channelFilter.ts).
  const channel = selectedFilters.channel || 'all';
  const allInboxesLabel =
    channel === 'all'
      ? i18n.t('FILTER.ALL_INBOXES')
      : i18n.t('FILTER.ALL_IN_CHANNEL', { channel: channelLabel(channel) });
  const getInboxOptions = (inboxes: { id: number; name: string }[]) => {
    const options: Record<string, string> = {
      '0': allInboxesLabel,
    };
    inboxesOfChannel(inboxes as Parameters<typeof inboxesOfChannel>[0], channel).forEach(inbox => {
      options[inbox.id] = inbox.name;
    });
    return options;
  };

  const dynamicFilterOptions = [
    ...ConversationFilterOptions,
    {
      type: 'inbox_id' as const,
      options: getInboxOptions(inboxes),
      defaultFilter: allInboxesLabel,
    },
  ];

  const handleFilterButtonPress = (type: string) => {
    dispatch(setBottomSheetState(type as BottomSheetType));
  };

  return (
    <FilterBar
      allFilters={dynamicFilterOptions}
      selectedFilters={selectedFilters}
      onFilterPress={handleFilterButtonPress}
    />
  );
};
