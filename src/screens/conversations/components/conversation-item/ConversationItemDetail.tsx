import { useTailwind } from '@/theme/useTailwind';
/* eslint-disable react/display-name */
import React, { memo, useState } from 'react';
import { Text } from 'react-native';
import { LinearTransition } from 'react-native-reanimated';
import { isEqual } from 'lodash';

import { AnimatedNativeView, NativeView } from '@/components-next/native-components';
import {
  Agent,
  Conversation,
  ConversationAdditionalAttributes,
  Label,
  Message,
  Team,
} from '@/types';

import { ConversationId } from './ConversationId';
import { ConversationLastMessage } from './ConversationLastMessage';
import { ChannelIndicator } from '@/components-next/list-components';
import { UnreadIndicator } from './UnreadIndicator';
import { SLAIndicator } from './SLAIndicator';
import { ConversationChips } from './ConversationChips';
import { LastActivityTime } from './LastActivityTime';
import { SLA } from '@/types/common/SLA';
import { Inbox } from '@/types/Inbox';
import { TypingMessage } from './TypingMessage';
import { PinMark } from './PinMark';
import { IOS_LIST_TEXT, useIOSListText } from '@/utils';

type ConversationDetailSubCellProps = Pick<
  Conversation,
  'id' | 'priority' | 'labels' | 'unreadCount' | 'inboxId' | 'slaPolicyId'
> & {
  senderName: string | null;
  assignee: Agent | null;
  team?: Team | null;
  timestamp: number;
  lastMessage?: Message | null;
  inbox: Inbox | null;
  appliedSla: SLA | null;
  appliedSlaConversationDetails?:
    | {
        firstReplyCreatedAt: number;
        waitingSince: number;
        status: string;
      }
    | Record<string, never>;
  additionalAttributes?: ConversationAdditionalAttributes;
  allLabels: Label[];
  typingText?: string;
  teamPin?: Conversation['teamPin'];
  myPin?: Conversation['myPin'];
};

const checkIfPropsAreSame = (
  prev: ConversationDetailSubCellProps,
  next: ConversationDetailSubCellProps,
) => {
  const arePropsEqual = isEqual(prev, next);
  return arePropsEqual;
};

export const ConversationItemDetail = memo((props: ConversationDetailSubCellProps) => {
  const tailwind = useTailwind();
  const iosText = useIOSListText();
  const {
    id: conversationId,
    priority,
    unreadCount,
    labels,
    assignee,
    team = null,
    senderName,
    timestamp,
    slaPolicyId,
    lastMessage,
    inbox,
    appliedSla,
    appliedSlaConversationDetails,
    additionalAttributes,
    allLabels,
    typingText,
    teamPin,
    myPin,
  } = props;

  const [shouldShowSLA, setShouldShowSLA] = useState(true);

  const hasLabels = labels.length > 0;

  // A conversation can carry a policy id without the applied SLA record being
  // serialised, so the record itself gates the indicator.
  const hasSLA = !!slaPolicyId && !!appliedSla && shouldShowSLA;
  const hasChips = hasSLA || hasLabels || !!priority || !!assignee || !!team;

  if (!lastMessage) {
    return null;
  }

  return (
    <AnimatedNativeView
      layout={LinearTransition.springify().mass(1).damping(21).stiffness(115)}
      style={tailwind.style(
        // SmartBiz: no row dividers; unread rows stand out by weight instead.
        'flex-1 gap-1 py-3',
        iosText ? 'pr-2.5' : '',
      )}>
      <AnimatedNativeView
        style={tailwind.style(
          'flex flex-row justify-between items-center',
          iosText ? 'h-[22px]' : 'h-[24px]',
        )}>
        <AnimatedNativeView
          style={tailwind.style(
            'flex flex-row flex-1 items-center gap-[5px] mr-2',
            iosText ? 'h-[22px]' : 'h-[24px]',
          )}>
          <Text
            numberOfLines={1}
            style={tailwind.style(
              'flex-shrink text-base tracking-[0.24px] text-gray-950 capitalize',
              unreadCount > 0 ? 'font-inter-semibold-20' : 'font-inter-normal-20',
              iosText && IOS_LIST_TEXT.title,
              iosText && (unreadCount > 0 ? IOS_LIST_TEXT.unreadTitle : IOS_LIST_TEXT.readTitle),
            )}>
            {senderName}
          </Text>
          <NativeView style={tailwind.style('flex-shrink-0')}>
            <ConversationId id={conversationId} />
          </NativeView>
          <PinMark teamPin={teamPin} myPin={myPin} />
        </AnimatedNativeView>
        <AnimatedNativeView
          style={tailwind.style('flex flex-row flex-shrink-0 items-center gap-2')}>
          {inbox && <ChannelIndicator inbox={inbox} additionalAttributes={additionalAttributes} />}
          <LastActivityTime timestamp={timestamp} />
        </AnimatedNativeView>
      </AnimatedNativeView>
      <AnimatedNativeView style={tailwind.style('flex flex-row items-end gap-2')}>
        {typingText ? (
          <TypingMessage typingText={typingText} />
        ) : (
          <ConversationLastMessage
            numberOfLines={hasChips ? 1 : 2}
            lastMessage={lastMessage as Message}
          />
        )}
        {unreadCount >= 1 && (
          <NativeView style={tailwind.style('flex-shrink-0')}>
            <UnreadIndicator count={unreadCount} />
          </NativeView>
        )}
      </AnimatedNativeView>
      {hasChips ? (
        // SmartBiz: priority / assignee / team / labels as coloured chips.
        <ConversationChips
          priority={priority}
          assignee={assignee}
          team={team}
          labels={labels}
          allLabels={allLabels}
          before={
            hasSLA && appliedSla ? (
              <SLAIndicator
                conversationId={conversationId}
                slaPolicyId={slaPolicyId}
                appliedSla={appliedSla}
                appliedSlaConversationDetails={
                  appliedSlaConversationDetails as {
                    firstReplyCreatedAt: number;
                    waitingSince: number;
                    status: string;
                  }
                }
                onSLAStatusChange={setShouldShowSLA}
              />
            ) : null
          }
        />
      ) : null}
    </AnimatedNativeView>
  );
}, checkIfPropsAreSame);
