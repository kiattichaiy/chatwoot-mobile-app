import React from 'react';
import { ImageURISource, Text, View } from 'react-native';

import { Avatar, Icon } from '@/components-next/common';
import { getPriorityIcon } from '@/components-next/list-components';
import { TeamIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { Agent, ConversationPriority, Label, Team } from '@/types';
import i18n from '@/i18n';

// SmartBiz: priority, assignee, team and labels of a conversation row as
// coloured chips (same set and colours as the web conversation card).

const MAX_LABELS = 2;

const PRIORITY_STYLE: Record<NonNullable<ConversationPriority>, { chip: string; text: string }> = {
  urgent: { chip: 'bg-ruby-100 border-ruby-500', text: 'text-ruby-900' },
  high: { chip: 'bg-amber-100 border-amber-600', text: 'text-amber-950' },
  medium: { chip: 'bg-blue-100 border-blue-500', text: 'text-blue-900' },
  low: { chip: 'bg-slate-100 border-slate-500', text: 'text-slate-900' },
};

// Soft shadow so the chips sit above the row.
const chipShadow = {
  shadowColor: '#101828',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.06,
  shadowRadius: 2,
  elevation: 1,
};

const CHIP = 'flex-row items-center h-6 px-2 rounded-lg border gap-1 flex-shrink';
const CHIP_TEXT = 'text-xs leading-[16px] font-inter-medium-24';

type ConversationChipsProps = {
  priority: ConversationPriority | null;
  assignee: Agent | null;
  team: Team | null;
  labels: string[];
  allLabels: Label[];
  before?: React.ReactNode;
};

export const ConversationChips = ({
  priority,
  assignee,
  team,
  labels,
  allLabels,
  before,
}: ConversationChipsProps) => {
  const tailwind = useTailwind();
  const activeLabels = allLabels.filter(label => labels.includes(label.title));
  const visibleLabels = activeLabels.slice(0, MAX_LABELS);
  const hiddenCount = activeLabels.length - visibleLabels.length;
  const priorityStyle = priority ? PRIORITY_STYLE[priority] : null;

  return (
    <View style={tailwind.style('flex-row items-center gap-1.5 overflow-hidden')}>
      {before}
      {priority && priorityStyle ? (
        <View style={[tailwind.style(CHIP, priorityStyle.chip), chipShadow]}>
          <Icon icon={getPriorityIcon(priority)} size={14} />
          <Text numberOfLines={1} style={tailwind.style(CHIP_TEXT, priorityStyle.text)}>
            {i18n.t(`CONVERSATION.PRIORITY.OPTIONS.${priority.toUpperCase()}`)}
          </Text>
        </View>
      ) : null}
      {assignee ? (
        <View
          style={[
            tailwind.style(CHIP, 'bg-iris-100 border-iris-500 pl-1 max-w-[130px]'),
            chipShadow,
          ]}>
          <Avatar
            size="xs"
            name={assignee.name as string}
            src={{ uri: assignee.thumbnail } as ImageURISource}
          />
          <Text numberOfLines={1} style={tailwind.style(CHIP_TEXT, 'text-iris-900 flex-shrink')}>
            {assignee.name}
          </Text>
        </View>
      ) : null}
      {team ? (
        <View
          style={[tailwind.style(CHIP, 'bg-teal-100 border-teal-500 max-w-[120px]'), chipShadow]}>
          <Icon icon={<TeamIcon />} size={14} />
          <Text numberOfLines={1} style={tailwind.style(CHIP_TEXT, 'text-teal-900 flex-shrink')}>
            {team.name}
          </Text>
        </View>
      ) : null}
      {visibleLabels.map(label => (
        <View
          key={label.id}
          style={[
            tailwind.style(CHIP, 'max-w-[130px]'),
            { backgroundColor: `${label.color}26`, borderColor: `${label.color}80` },
            chipShadow,
          ]}>
          <View
            style={[tailwind.style('h-2 w-2 rounded-full'), { backgroundColor: label.color }]}
          />
          <Text numberOfLines={1} style={tailwind.style(CHIP_TEXT, 'text-gray-950 flex-shrink')}>
            {label.title}
          </Text>
        </View>
      ))}
      {hiddenCount > 0 ? (
        <View style={[tailwind.style(CHIP, 'bg-gray-100 border-gray-400'), chipShadow]}>
          <Text style={tailwind.style(CHIP_TEXT, 'text-gray-800')}>{`+${hiddenCount}`}</Text>
        </View>
      ) : null}
    </View>
  );
};
