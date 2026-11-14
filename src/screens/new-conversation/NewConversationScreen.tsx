import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Avatar } from '@/components-next/common';
import { Icon } from '@/components-next/common/icon';
import { Button } from '@/components-next/button/Button';
import i18n from '@/i18n';
import { FullScreenPage } from '@/navigation/split/FullScreenPage';
import { PageHeader } from '@/navigation/split/PageHeader';
import type { TabBarExcludedScreenParamList } from '@/navigation/tabs/AppTabs';
import { SearchIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import type { Channel } from '@/types';
import { getChannelIcon, useHaptic } from '@/utils';
import { showToast } from '@/utils/toastUtils';

import { ContactOption, InboxOption, NewConversationService } from './newConversationService';

type Props = NativeStackScreenProps<TabBarExcludedScreenParamList, 'NewConversation'>;

const SEARCH_DELAY_MS = 300;

const ContactRow = ({ contact, onPress }: { contact: ContactOption; onPress: () => void }) => {
  const tailwind = useTailwind();
  const detail = contact.email || contact.phoneNumber;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) =>
        tailwind.style('flex-row items-center gap-3 px-4 py-3', pressed ? 'bg-gray-100' : '')
      }>
      <Avatar size="lg" name={contact.name} src={{ uri: contact.thumbnail ?? undefined }} />
      <View style={tailwind.style('flex-1')}>
        <Text
          numberOfLines={1}
          style={tailwind.style('text-base leading-[22px] font-inter-medium-24 text-gray-950')}>
          {contact.name}
        </Text>
        {detail ? (
          <Text
            numberOfLines={1}
            style={tailwind.style('text-sm leading-[20px] font-inter-normal-20 text-gray-900')}>
            {detail}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
};

const InboxCard = ({
  inbox,
  selected,
  onPress,
}: {
  inbox: InboxOption;
  selected: boolean;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={tailwind.style(
        'flex-row items-center gap-3 px-4 h-14 rounded-[14px] border',
        selected ? 'border-blue-700 bg-blue-50' : 'border-gray-300 bg-white',
      )}>
      <Icon icon={getChannelIcon(inbox.channelType as Channel, '', '')} size={20} />
      <Text
        numberOfLines={1}
        style={tailwind.style(
          'flex-1 text-base leading-[22px] text-gray-950',
          selected ? 'font-inter-semibold-20' : 'font-inter-normal-20',
        )}>
        {inbox.name}
      </Text>
      <View
        style={tailwind.style(
          'h-5 w-5 rounded-full items-center justify-center border-2',
          selected ? 'border-blue-700' : 'border-gray-500',
        )}>
        {selected ? <View style={tailwind.style('h-2.5 w-2.5 rounded-full bg-blue-700')} /> : null}
      </View>
    </Pressable>
  );
};

const NewConversationScreen = ({ navigation }: Props) => {
  const tailwind = useTailwind();
  const haptic = useHaptic('success');
  const { bottom } = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const [contacts, setContacts] = useState<ContactOption[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [contact, setContact] = useState<ContactOption | null>(null);
  const [inboxes, setInboxes] = useState<InboxOption[]>([]);
  const [loadingInboxes, setLoadingInboxes] = useState(false);
  const [inboxId, setInboxId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  // Contact list: recent contacts, or the search result while typing.
  useEffect(() => {
    if (contact) return;
    let active = true;
    setLoadingContacts(true);
    const timer = setTimeout(() => {
      NewConversationService.findContacts(query)
        .then(result => active && setContacts(result))
        .catch(() => active && setContacts([]))
        .finally(() => active && setLoadingContacts(false));
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, contact]);

  const pickContact = useCallback((picked: ContactOption) => {
    setContact(picked);
    setInboxes([]);
    setInboxId(null);
    setLoadingInboxes(true);
    NewConversationService.contactableInboxes(picked.id)
      .then(result => {
        setInboxes(result);
        if (result.length === 1) setInboxId(result[0].id);
      })
      .catch(() => setInboxes([]))
      .finally(() => setLoadingInboxes(false));
  }, []);

  const canSend = !!contact && !!inboxId && message.trim().length > 0 && !sending;

  // Back from the compose step returns to the contact list, not out of the screen.
  const backToContacts = useCallback(() => {
    if (!contact || sending) return false;
    setContact(null);
    return true;
  }, [contact, sending]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', backToContacts);
    return () => sub.remove();
  }, [backToContacts]);

  const send = async () => {
    if (!contact || !inboxId || !canSend) return;
    setSending(true);
    try {
      const conversationId = await NewConversationService.create({
        contactId: contact.id,
        inboxId,
        sourceId: inboxes.find(inbox => inbox.id === inboxId)?.sourceId,
        message,
      });
      haptic?.();
      navigation.replace('ChatScreen', { conversationId });
    } catch {
      showToast({ message: i18n.t('NEW_CONVERSATION.ERROR') });
      setSending(false);
    }
  };

  return (
    <FullScreenPage>
      <PageHeader
        title={i18n.t('NEW_CONVERSATION.TITLE')}
        onBack={() => {
          if (!backToContacts()) navigation.goBack();
        }}
      />
      {!contact ? (
        <View style={tailwind.style('flex-1')}>
          <View
            style={tailwind.style(
              'mx-4 mt-2 mb-2 h-12 px-4 flex-row items-center gap-3 rounded-full bg-gray-100',
            )}>
            <Icon size={20} icon={<SearchIcon stroke={tailwind.color('text-gray-900')} />} />
            <TextInput
              autoFocus
              value={query}
              onChangeText={setQuery}
              placeholder={i18n.t('NEW_CONVERSATION.SEARCH_CONTACT')}
              placeholderTextColor={tailwind.color('text-gray-800')}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={tailwind.style(
                'flex-1 h-12 text-base font-inter-normal-20 leading-[22px] text-gray-950',
              )}
            />
            {loadingContacts ? (
              <ActivityIndicator size="small" color={tailwind.color('text-blue-700')} />
            ) : null}
          </View>
          <Text
            style={tailwind.style(
              'px-4 pt-2 pb-1 text-sm leading-[20px] font-inter-medium-24 text-gray-900',
            )}>
            {i18n.t(query.trim() ? 'NEW_CONVERSATION.RESULTS' : 'NEW_CONVERSATION.RECENT')}
          </Text>
          <FlatList
            data={contacts}
            keyExtractor={item => String(item.id)}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: bottom + 24 }}
            renderItem={({ item }) => (
              <ContactRow contact={item} onPress={() => pickContact(item)} />
            )}
            ListEmptyComponent={
              loadingContacts ? null : (
                <Text
                  style={tailwind.style(
                    'px-4 py-8 text-center text-base leading-[22px] font-inter-normal-20 text-gray-900',
                  )}>
                  {i18n.t('NEW_CONVERSATION.NO_CONTACTS')}
                </Text>
              )
            }
          />
        </View>
      ) : (
        <KeyboardAwareScrollView
          keyboardShouldPersistTaps="handled"
          bottomOffset={24}
          contentContainerStyle={[
            tailwind.style('px-4 pt-2 gap-6'),
            { paddingBottom: bottom + 24 },
          ]}>
          <View style={tailwind.style('gap-2')}>
            <Text
              style={tailwind.style('text-sm leading-[20px] font-inter-medium-24 text-gray-900')}>
              {i18n.t('NEW_CONVERSATION.TO')}
            </Text>
            <View
              style={tailwind.style(
                'flex-row items-center gap-3 px-4 py-3 rounded-[14px] border border-gray-300',
              )}>
              <Avatar size="lg" name={contact.name} src={{ uri: contact.thumbnail ?? undefined }} />
              <View style={tailwind.style('flex-1')}>
                <Text
                  numberOfLines={1}
                  style={tailwind.style(
                    'text-base leading-[22px] font-inter-semibold-20 text-gray-950',
                  )}>
                  {contact.name}
                </Text>
                {contact.email || contact.phoneNumber ? (
                  <Text
                    numberOfLines={1}
                    style={tailwind.style(
                      'text-sm leading-[20px] font-inter-normal-20 text-gray-900',
                    )}>
                    {contact.email || contact.phoneNumber}
                  </Text>
                ) : null}
              </View>
              <Pressable hitSlop={12} onPress={() => setContact(null)} disabled={sending}>
                <Text style={tailwind.style('text-sm font-inter-medium-24 text-blue-700')}>
                  {i18n.t('NEW_CONVERSATION.CHANGE')}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={tailwind.style('gap-2')}>
            <Text
              style={tailwind.style('text-sm leading-[20px] font-inter-medium-24 text-gray-900')}>
              {i18n.t('NEW_CONVERSATION.VIA')}
            </Text>
            {loadingInboxes ? (
              <ActivityIndicator color={tailwind.color('text-blue-700')} />
            ) : inboxes.length === 0 ? (
              <Text
                style={tailwind.style(
                  'text-base leading-[22px] font-inter-normal-20 text-gray-900',
                )}>
                {i18n.t('NEW_CONVERSATION.NO_INBOXES')}
              </Text>
            ) : (
              inboxes.map(inbox => (
                <InboxCard
                  key={inbox.id}
                  inbox={inbox}
                  selected={inbox.id === inboxId}
                  onPress={() => setInboxId(inbox.id)}
                />
              ))
            )}
          </View>

          <View style={tailwind.style('gap-2')}>
            <Text
              style={tailwind.style('text-sm leading-[20px] font-inter-medium-24 text-gray-900')}>
              {i18n.t('NEW_CONVERSATION.MESSAGE')}
            </Text>
            <TextInput
              multiline
              value={message}
              onChangeText={setMessage}
              editable={!sending}
              placeholder={i18n.t('NEW_CONVERSATION.MESSAGE_PLACEHOLDER')}
              placeholderTextColor={tailwind.color('text-gray-800')}
              textAlignVertical="top"
              style={tailwind.style(
                'min-h-[120px] px-4 py-3 rounded-[14px] border border-gray-400 bg-white',
                'text-base leading-[22px] font-inter-normal-20 text-gray-950',
              )}
            />
          </View>

          <Button
            text={i18n.t(sending ? 'NEW_CONVERSATION.SENDING' : 'NEW_CONVERSATION.SEND')}
            handlePress={send}
            disabled={!canSend}
          />
        </KeyboardAwareScrollView>
      )}
    </FullScreenPage>
  );
};

export default NewConversationScreen;
