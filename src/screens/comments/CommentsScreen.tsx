// SmartBiz: Settings → Shop → Comments (web custom/docs/specs/mobile-comments.md §3).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { FullScreenPage } from '@/navigation/split/FullScreenPage';
import { PageHeader } from '@/navigation/split/PageHeader';
import type { TabBarExcludedScreenParamList } from '@/navigation/tabs/AppTabs';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import {
  CommentService,
  MAX_REPLY,
  REPLY_STATUS_STYLE,
  SKIP_REASONS,
  canReply,
  hasMore,
  serverError,
  type CommentEvent,
  type CommentFilter,
} from '@/store/comments/commentService';

type CommentsScreenProps = NativeStackScreenProps<TabBarExcludedScreenParamList, 'Comments'>;

const FILTERS: CommentFilter[] = ['unanswered', 'all'];

const pad = (value: number) => String(value).padStart(2, '0');
const formatTime = (unix: number | null) => {
  if (!unix) return '';
  const date = new Date(unix * 1000);
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

const reasonText = (event: CommentEvent) => {
  if (event.error) return event.error;
  if (!event.skip_reason) return '';
  return SKIP_REASONS.includes(event.skip_reason)
    ? i18n.t(`COMMENTS.SKIP_REASONS.${event.skip_reason.toUpperCase()}`)
    : event.skip_reason;
};

const CommentsScreen = ({ navigation }: CommentsScreenProps) => {
  const tailwind = useTailwind();
  const { bottom } = useSafeAreaInsets();
  const [filter, setFilter] = useState<CommentFilter>('unanswered');
  const [events, setEvents] = useState<CommentEvent[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const request = useRef(0);

  const [replyTo, setReplyTo] = useState<CommentEvent | null>(null);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [sentChat, setSentChat] = useState<number | null>(null);

  const load = useCallback(async (status: CommentFilter, nextPage: number) => {
    const id = ++request.current;
    setFailed(false);
    setLoading(true);
    try {
      const data = await CommentService.list(status, nextPage);
      if (id !== request.current) return;
      setEvents(current => (nextPage === 1 ? data.payload : [...current, ...data.payload]));
      setCount(data.meta.count);
      setPage(nextPage);
    } catch {
      if (id === request.current) setFailed(true);
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setEvents([]);
    load(filter, 1);
  }, [filter, load]);

  // The reply sheet is an overlay (not a Modal) so the keyboard pushes it up on Android too;
  // the back button closes it first.
  useEffect(() => {
    if (!replyTo) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setReplyTo(null);
      return true;
    });
    return () => subscription.remove();
  }, [replyTo]);

  const refresh = async () => {
    setRefreshing(true);
    await load(filter, 1);
    setRefreshing(false);
  };

  const openChat = (conversationId: number) => {
    setReplyTo(null);
    navigation.navigate('ChatScreen', { conversationId });
  };

  const startReply = (event: CommentEvent) => {
    setReplyTo(event);
    setContent('');
    setReplyError('');
    setSentChat(null);
  };

  const sendReply = async () => {
    if (!replyTo || sending) return;
    setSending(true);
    setReplyError('');
    try {
      const data = await CommentService.privateReply(replyTo.id, content.trim());
      setEvents(current => current.map(event => (event.id === data.event.id ? data.event : event)));
      setSentChat(data.conversation_display_id);
    } catch (error) {
      setReplyError(serverError(error) ?? i18n.t('COMMENTS.REPLY_ERROR'));
      // The server records the failure on the comment; show it in the list too.
      load(filter, 1);
    } finally {
      setSending(false);
    }
  };

  const action = (key: string, label: string, onPress: () => void, primary = false) => (
    <Pressable
      key={key}
      testID={key}
      onPress={onPress}
      style={tailwind.style(
        'px-3 py-1.5 rounded-full',
        primary ? 'bg-blue-800' : 'bg-white border border-gray-200',
      )}>
      <Text
        style={tailwind.style(
          'text-xs font-inter-medium-24',
          primary ? 'text-white' : 'text-gray-900',
        )}>
        {label}
      </Text>
    </Pressable>
  );

  const renderEvent = ({ item: event }: { item: CommentEvent }) => {
    const reason = reasonText(event);
    return (
      <View
        testID={`comment-${event.id}`}
        style={tailwind.style('mx-4 mb-3 p-3 rounded-2xl bg-white gap-1.5')}>
        <View style={tailwind.style('flex-row items-center gap-2')}>
          <Text
            numberOfLines={1}
            style={tailwind.style('flex-1 text-sm font-inter-medium-24 text-gray-950')}>
            {event.author_name || '—'}
          </Text>
          <Text style={tailwind.style('text-xs text-gray-700')}>
            {i18n.t(
              `COMMENTS.PLATFORM.${event.platform === 'instagram' ? 'INSTAGRAM' : 'FACEBOOK'}`,
            )}
          </Text>
          {event.live ? (
            <Text
              style={tailwind.style(
                'px-2 py-0.5 text-xs rounded-full overflow-hidden bg-ruby-100 text-ruby-900',
              )}>
              {i18n.t('COMMENTS.LIVE')}
            </Text>
          ) : null}
        </View>
        {event.text ? (
          <Text style={tailwind.style('text-sm text-gray-950')}>{event.text}</Text>
        ) : null}
        <View style={tailwind.style('flex-row flex-wrap items-center gap-2')}>
          <Text style={tailwind.style('text-xs text-gray-700')}>
            {formatTime(event.commented_at ?? event.created_at)}
          </Text>
          <Text
            testID={`comment-status-${event.id}`}
            style={tailwind.style(
              'px-2 py-0.5 text-xs rounded-full overflow-hidden',
              REPLY_STATUS_STYLE[event.private_reply_status] ?? REPLY_STATUS_STYLE.none,
            )}>
            {i18n.t(`COMMENTS.STATUS.${String(event.private_reply_status).toUpperCase()}`)}
          </Text>
          {reason ? (
            <Text style={tailwind.style('flex-1 text-xs text-gray-700')}>{reason}</Text>
          ) : null}
        </View>
        <View style={tailwind.style('flex-row flex-wrap gap-2 pt-1')}>
          {canReply(event) &&
            action(
              `comment-reply-${event.id}`,
              i18n.t('COMMENTS.REPLY'),
              () => startReply(event),
              true,
            )}
          {event.conversation_display_id
            ? action(`comment-chat-${event.id}`, i18n.t('COMMENTS.OPEN_CHAT'), () =>
                openChat(event.conversation_display_id as number),
              )
            : null}
          {event.post_url
            ? action(`comment-post-${event.id}`, i18n.t('COMMENTS.OPEN_POST'), () =>
                Linking.openURL(event.post_url as string),
              )
            : null}
        </View>
      </View>
    );
  };

  const footer = () => {
    if (failed) {
      return (
        <Pressable
          onPress={() => load(filter, events.length ? page + 1 : 1)}
          style={tailwind.style('mx-4 p-4 rounded-xl bg-ruby-100')}>
          <Text style={tailwind.style('text-sm text-ruby-900')}>{i18n.t('COMMENTS.ERROR')}</Text>
        </Pressable>
      );
    }
    if (loading) {
      return (
        <Text style={tailwind.style('p-6 text-center text-gray-700')}>
          {i18n.t('COMMENTS.LOADING')}
        </Text>
      );
    }
    if (!events.length) {
      return (
        <Text style={tailwind.style('p-6 text-center text-sm text-gray-700')}>
          {i18n.t('COMMENTS.EMPTY')}
        </Text>
      );
    }
    if (!hasMore(events.length, count)) return null;
    return (
      <View style={tailwind.style('items-center pb-2')}>
        {action('comments-load-more', i18n.t('COMMENTS.LOAD_MORE'), () => load(filter, page + 1))}
      </View>
    );
  };

  const trimmed = content.trim();

  return (
    <FullScreenPage background="bg-gray-50">
      <PageHeader title={i18n.t('COMMENTS.TITLE')} onBack={navigation.goBack} />
      <View style={tailwind.style('flex-row items-center gap-2 px-4 pt-2 pb-2')}>
        {FILTERS.map(value => (
          <Pressable
            key={value}
            testID={`comments-filter-${value}`}
            onPress={() => setFilter(value)}
            style={tailwind.style(
              'px-3 py-1.5 rounded-full',
              filter === value ? 'bg-blue-800' : 'bg-white border border-gray-200',
            )}>
            <Text
              style={tailwind.style(
                'text-sm font-inter-medium-24',
                filter === value ? 'text-white' : 'text-gray-900',
              )}>
              {i18n.t(`COMMENTS.FILTER.${value.toUpperCase()}`)}
            </Text>
          </Pressable>
        ))}
        <Text
          testID="comments-count"
          style={tailwind.style('flex-1 text-right text-xs text-gray-700')}>
          {loading && !events.length ? '' : i18n.t('COMMENTS.COUNT', { count })}
        </Text>
      </View>
      <FlatList
        data={events}
        keyExtractor={event => String(event.id)}
        renderItem={renderEvent}
        ListFooterComponent={footer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: bottom + 24 }}
      />
      {replyTo ? (
        <KeyboardAvoidingView
          behavior="padding"
          style={tailwind.style('absolute inset-0 justify-end bg-black/40')}>
          <Pressable style={tailwind.style('flex-1')} onPress={() => setReplyTo(null)} />
          <View
            testID="comment-reply-sheet"
            style={[
              tailwind.style('p-4 rounded-t-3xl bg-white gap-3'),
              { paddingBottom: bottom + 16 },
            ]}>
            <Text style={tailwind.style('text-base font-inter-580-24 text-gray-950')}>
              {i18n.t('COMMENTS.REPLY')}
            </Text>
            <Text style={tailwind.style('text-xs text-gray-700')}>
              {i18n.t('COMMENTS.REPLY_HINT', { name: replyTo?.author_name || '—' })}
            </Text>
            {replyTo?.text ? (
              <Text
                numberOfLines={3}
                style={tailwind.style('p-2 rounded-xl bg-gray-100 text-sm text-gray-900')}>
                {replyTo.text}
              </Text>
            ) : null}
            {sentChat !== null ? (
              <>
                <Text testID="comment-reply-sent" style={tailwind.style('text-sm text-teal-900')}>
                  {i18n.t('COMMENTS.SENT')}
                </Text>
                <View style={tailwind.style('flex-row justify-end gap-2')}>
                  {action('comment-reply-close', i18n.t('COMMENTS.CLOSE'), () => setReplyTo(null))}
                  {action(
                    'comment-reply-open-chat',
                    i18n.t('COMMENTS.OPEN_CHAT'),
                    () => openChat(sentChat),
                    true,
                  )}
                </View>
              </>
            ) : (
              <>
                <TextInput
                  testID="comment-reply-input"
                  value={content}
                  onChangeText={setContent}
                  maxLength={MAX_REPLY}
                  multiline
                  placeholder={i18n.t('COMMENTS.MESSAGE')}
                  placeholderTextColor={tailwind.color('text-gray-700')}
                  style={tailwind.style(
                    'min-h-[96px] max-h-[200px] p-3 rounded-xl border border-gray-200 text-sm text-gray-950',
                  )}
                  textAlignVertical="top"
                />
                <View style={tailwind.style('flex-row items-center gap-2')}>
                  <Text style={tailwind.style('flex-1 text-xs text-gray-700')}>
                    {`${content.length}/${MAX_REPLY}`}
                  </Text>
                  {action('comment-reply-cancel', i18n.t('COMMENTS.CLOSE'), () => setReplyTo(null))}
                  <Pressable
                    testID="comment-reply-send"
                    disabled={!trimmed || sending}
                    onPress={sendReply}
                    style={tailwind.style(
                      'px-4 py-1.5 rounded-full',
                      !trimmed || sending ? 'bg-gray-300' : 'bg-blue-800',
                    )}>
                    <Text style={tailwind.style('text-sm font-inter-medium-24 text-white')}>
                      {sending ? i18n.t('COMMENTS.SENDING') : i18n.t('COMMENTS.SEND')}
                    </Text>
                  </Pressable>
                </View>
                {replyError ? (
                  <Text
                    testID="comment-reply-error"
                    style={tailwind.style('text-sm text-ruby-900')}>
                    {replyError}
                  </Text>
                ) : null}
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      ) : null}
    </FullScreenPage>
  );
};

export default CommentsScreen;
