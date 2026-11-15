import React from 'react';
import { ImageURISource, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Avatar } from '@/components-next/common';
import { getPriorityIcon } from '@/components-next/list-components';
import { useAppAppearance } from '@/theme/appearance';
import { SMARTBIZ_COLORS } from '@/theme/colors/smartbiz';
import { useTailwind } from '@/theme/useTailwind';
import { Agent, ConversationPriority, Label, Team } from '@/types';
import i18n from '@/i18n';

import { mixOver } from './chipColours';

// SmartBiz: priority, assignee, team and labels of a conversation row as
// coloured chips (same set and colours as the web conversation card).

const MAX_LABELS = 2;

const PRIORITY_STYLE: Record<NonNullable<ConversationPriority>, { chip: string; text: string }> = {
  urgent: { chip: 'bg-ruby-100 border-ruby-500', text: 'text-ruby-900' },
  high: { chip: 'bg-amber-100 border-amber-600', text: 'text-amber-950' },
  medium: { chip: 'bg-blue-100 border-blue-500', text: 'text-blue-900' },
  low: { chip: 'bg-slate-100 border-slate-500', text: 'text-slate-900' },
};

// Soft shadow so the chips sit above the row. Chip backgrounds must be opaque:
// Android draws the elevation shadow through translucent fills.
const chipShadow = {
  shadowColor: '#101828',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.06,
  shadowRadius: 2,
  elevation: 1,
};

// Chips keep their size and wrap to a new line instead of squashing each other.
const CHIP = 'flex-row items-center h-6 px-2 rounded-lg border gap-1 flex-shrink-0';
const CHIP_TEXT = 'text-xs leading-[16px] font-inter-medium-24 flex-shrink';

const TeamGlyph = ({ colour }: { colour: string }) => (
  <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 21a8 8 0 0 0-16 0M10 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"
      stroke={colour}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const LabelDot = ({ colour }: { colour: string }) => (
  <Svg width={8} height={8} viewBox="0 0 8 8">
    <Circle cx={4} cy={4} r={4} fill={colour} />
  </Svg>
);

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
  const isDark = useAppAppearance() === 'dark';
  const surface = isDark ? SMARTBIZ_COLORS.cardDark : '#FFFFFF';
  const activeLabels = allLabels.filter(label => labels.includes(label.title));
  const visibleLabels = activeLabels.slice(0, MAX_LABELS);
  const hiddenCount = activeLabels.length - visibleLabels.length;
  const priorityStyle = priority ? PRIORITY_STYLE[priority] : null;

  const labelColours = (colour: string) => ({
    backgroundColor: mixOver(colour, surface, isDark ? 0.24 : 0.14) ?? surface,
    borderColor: mixOver(colour, surface, isDark ? 0.6 : 0.5) ?? colour,
  });

  return (
    <View style={tailwind.style('flex-row flex-wrap items-center gap-1.5')}>
      {before}
      {priority && priorityStyle ? (
        <View style={[tailwind.style(CHIP, priorityStyle.chip, 'pl-1'), chipShadow]}>
          <View style={tailwind.style('h-4 w-4 items-center justify-center overflow-hidden')}>
            <View style={{ transform: [{ scale: 0.8 }] }}>{getPriorityIcon(priority)}</View>
          </View>
          <Text numberOfLines={1} style={tailwind.style(CHIP_TEXT, priorityStyle.text)}>
            {i18n.t(`CONVERSATION.PRIORITY.OPTIONS.${priority.toUpperCase()}`)}
          </Text>
        </View>
      ) : null}
      {assignee ? (
        <View
          style={[
            tailwind.style(CHIP, 'bg-iris-100 border-iris-500 pl-1 max-w-[150px]'),
            chipShadow,
          ]}>
          <Avatar
            size="xs"
            name={assignee.name as string}
            src={{ uri: assignee.thumbnail } as ImageURISource}
          />
          <Text numberOfLines={1} style={tailwind.style(CHIP_TEXT, 'text-iris-900')}>
            {assignee.name}
          </Text>
        </View>
      ) : null}
      {team ? (
        <View
          style={[tailwind.style(CHIP, 'bg-teal-100 border-teal-500 max-w-[140px]'), chipShadow]}>
          <TeamGlyph colour={tailwind.color('teal-900') ?? '#0E9384'} />
          <Text numberOfLines={1} style={tailwind.style(CHIP_TEXT, 'text-teal-900')}>
            {team.name}
          </Text>
        </View>
      ) : null}
      {visibleLabels.map(label => (
        <View
          key={label.id}
          style={[tailwind.style(CHIP, 'max-w-[140px]'), labelColours(label.color), chipShadow]}>
          <LabelDot colour={label.color} />
          <Text numberOfLines={1} style={tailwind.style(CHIP_TEXT, 'text-gray-950')}>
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
