import React, { useState } from 'react';
import { Alert } from 'react-native';

import { SettingsList } from '@/components-next/list-components';
import { useAppDispatch } from '@/hooks';
import i18n from '@/i18n';
import { conversationActions } from '@/store/conversation/conversationActions';
import type { Conversation } from '@/types';
import type { PinScope } from '@/utils/pins';

type Props = { conversationId: number } & Partial<Pick<Conversation, 'teamPin' | 'myPin'>>;

// SmartBiz: "ปักหมุด" section (custom/docs/specs/mobile-chat-parity.md §3.2.3). Servers older than
// SmartBiz Web 1.23.0 send no pin fields, so the section is hidden there (§3.2.5).
export const ConversationPinActions = ({ conversationId, teamPin, myPin }: Props) => {
  const dispatch = useAppDispatch();
  const [busy, setBusy] = useState(false);
  if (teamPin === undefined) return null;

  const toggle = async (scope: PinScope, pinned: boolean) => {
    setBusy(true);
    try {
      await dispatch(conversationActions.togglePin({ conversationId, scope, pinned })).unwrap();
    } catch (error) {
      const reason = (error as { error?: unknown } | null)?.error;
      Alert.alert(
        i18n.t('CONVERSATION.PINS.ERROR'),
        typeof reason === 'string' ? reason : i18n.t('COMMON.ERROR'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsList
      sectionTitle={i18n.t('CONVERSATION.PINS.TITLE')}
      list={[
        {
          title: i18n.t('CONVERSATION.PINS.ME'),
          checked: !!myPin,
          inactive: busy,
          onPressListItem: () => toggle('me', !myPin),
        },
        {
          title: i18n.t('CONVERSATION.PINS.TEAM'),
          checked: !!teamPin,
          inactive: busy,
          onPressListItem: () => toggle('team', !teamPin),
        },
      ]}
    />
  );
};
