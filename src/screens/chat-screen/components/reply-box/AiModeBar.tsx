import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

import { useAppDispatch } from '@/hooks';
import i18n from '@/i18n';
import { conversationActions } from '@/store/conversation/conversationActions';
import { useTailwind } from '@/theme/useTailwind';
import type { Conversation } from '@/types';

const ACTIVE_STATUSES = ['open', 'pending'];

// SmartBiz: who answers this chat, above the reply box, like the web's AiModeBar
// (custom/docs/specs/mobile-chat-parity.md §3.3). No bar without an AI on the inbox or on older servers.
export const AiModeBar = ({ conversation }: { conversation: Conversation }) => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const [saving, setSaving] = useState(false);
  const { id, aiMode, aiStaffTimeout, aiAvailable, status } = conversation;
  if (!aiMode || !ACTIVE_STATUSES.includes(status)) return null;

  const isAi = aiMode === 'ai';
  let hint = '';
  if (aiAvailable === false) hint = i18n.t('CONVERSATION.AI_MODE.UNAVAILABLE');
  else if (!isAi && (aiStaffTimeout ?? 0) > 0)
    hint = i18n.t('CONVERSATION.AI_MODE.TIMEOUT_HINT', { minutes: aiStaffTimeout });

  const switchMode = async () => {
    setSaving(true);
    try {
      await dispatch(
        conversationActions.setAiMode({ conversationId: id, mode: isAi ? 'staff' : 'ai' }),
      ).unwrap();
    } catch (error) {
      const reason = (error as { error?: unknown } | null)?.error;
      Alert.alert(
        i18n.t('CONVERSATION.AI_MODE.ERROR'),
        typeof reason === 'string' ? reason : i18n.t('CONVERSATION.AI_MODE.ERROR'),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View
      style={tailwind.style(
        'flex-row items-center gap-3 px-4 py-2 border-t border-gray-300',
        isAi ? 'bg-blue-50' : 'bg-gray-50',
      )}>
      <View style={tailwind.style('flex-1')}>
        <Text style={tailwind.style('text-sm font-inter-medium-24 text-gray-950')}>
          {isAi ? '🤖 ' : '👤 '}
          {i18n.t(isAi ? 'CONVERSATION.AI_MODE.AI_ACTIVE' : 'CONVERSATION.AI_MODE.STAFF_ACTIVE')}
        </Text>
        {hint ? <Text style={tailwind.style('text-xs text-gray-700')}>{hint}</Text> : null}
      </View>
      <Pressable
        onPress={switchMode}
        disabled={saving}
        accessibilityRole="button"
        accessibilityState={{ busy: saving, disabled: saving }}
        style={tailwind.style(
          'flex-row items-center gap-1 rounded-lg px-3 py-1.5',
          isAi ? 'bg-blue-700' : 'bg-white border border-gray-300',
        )}>
        {saving ? (
          <ActivityIndicator
            size="small"
            color={isAi ? '#FFFFFF' : tailwind.color('text-gray-950')}
          />
        ) : null}
        <Text
          style={tailwind.style(
            'text-sm font-inter-medium-24',
            isAi ? 'text-white' : 'text-gray-950',
          )}>
          {i18n.t(isAi ? 'CONVERSATION.AI_MODE.TAKE_OVER' : 'CONVERSATION.AI_MODE.LET_AI')}
        </Text>
      </Pressable>
    </View>
  );
};
