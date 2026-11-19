import { useTailwind } from '@/theme/useTailwind';
import { useCallback, useEffect, useState, useRef } from 'react';
import {
  StatusBar,
  Text,
  Platform,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated from 'react-native-reanimated';
// import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackActions, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import DeviceInfo from 'react-native-device-info';
import ChatWootWidget from '@chatwoot/react-native-widget';
import Clipboard from '@react-native-clipboard/clipboard';
import { useSelector } from 'react-redux';
import * as Application from 'expo-application';
import { Account, AvailabilityStatus } from '@/types';
import { switchAccount } from '@/utils/accountUtils';

import { RecentSearches } from '@/screens/search/utils/recentSearches';
import i18n from 'i18n';
import { HELP_CENTER_URL } from '@/constants/brand';
import { openURL } from '@/utils/urlUtils';

import {
  BottomSheetHeader,
  Button,
  LanguageList,
  AvailabilityStatusList,
  NotificationPreferences,
  SwitchAccount,
  SettingsList,
} from '@/components-next';
import { AppearancePicker } from './components/AppearancePicker';
import { Theme } from '@/types/common/Theme';
import { selectTheme } from '@/store/settings/settingsSelectors';
import { SheetRef } from '@/components-next/common/sheet/Sheet';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import { UserAvatar } from './components/UserAvatar';

import { LANGUAGES } from '@/constants';
import { useRefsContext } from '@/context';
import {
  AppearanceIcon,
  ChatIcon,
  ChatwootIcon,
  NotificationIcon,
  PhoneOutlineIcon,
  ShoppingBagIcon,
  SwitchIcon,
  TranslateIcon,
} from '@/svg-icons';
import { GenericListType } from '@/types';

import {
  IOS_DESIGN,
  useHaptic,
  useIsSplitLayout,
  useSideTabBarLayout,
  useTabBarHeight,
} from '@/utils';
import { HeaderSpacer, ScrollEdgeHeader, useScrollEdge } from '@/components-next/side-toolbar';
import { SettingsHeader } from './SettingsHeader';
import { DebugActions } from './components/DebugActions';
import { WorkPausedNote } from './components/WorkPausedNote';
import { useWorkPreferences } from './hooks/useWorkPreferences';
import { useSalesAvailable } from './hooks/useSalesAvailable';
import { useCommentsAvailable } from './hooks/useCommentsAvailable';
import { PushTestService } from '@/store/push-test/pushTestService';
import {
  selectCurrentUserAvailability,
  selectSupportsWorkPreferences,
  selectUser,
  selectAccounts,
} from '@/store/auth/authSelectors';
import { logout } from '@/store/auth/authSlice';
import { authActions } from '@/store/auth/authActions';
import {
  selectLocale,
  selectPushToken,
  selectServerVersion,
  selectChatwootVersion,
} from '@/store/settings/settingsSelectors';
import { settingsActions } from '@/store/settings/settingsActions';
import { setLocale } from '@/store/settings/settingsSlice';

import AnalyticsHelper from '@/utils/analyticsUtils';
import { PROFILE_EVENTS } from '@/constants/analyticsEvents';
import { getUserPermissions } from '@/utils/permissionUtils';
import { CONVERSATION_PERMISSIONS } from '@/constants/permissions';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { isVoiceCallEnabled } from '@/utils/inboxUtils';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { showToast } from '@/utils/toastUtils';
import { PaneHeader } from '@/navigation/split/PaneHeader';
import { getVoipToken } from '@/services/voice/chatwootCalls';
import { callActions } from '@/store/call/callActions';

const appName = Application.applicationName;
const appVersion = Application.nativeApplicationVersion;

const buildNumber = Application.nativeBuildVersion;
const appVersionDetails = buildNumber ? `${appVersion} (${buildNumber})` : appVersion;

type SettingsPane = 'availability' | 'notifications' | 'language' | 'account' | 'appearance';

const SettingsScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const appearance = useAppSelector(selectTheme) ?? 'system';
  const appearanceSheetRef = useRef<SheetRef>(null);
  const isSplit = useIsSplitLayout();
  const { width } = useWindowDimensions();
  const [pane, setPane] = useState<SettingsPane>('availability');
  const openPane = (next: SettingsPane, openSheetInstead: () => void) => () => {
    if (isSplit) {
      hapticSelection?.();
      setPane(next);
    } else {
      // SmartBiz: phones (iOS and Android) open the setting in a bottom sheet.
      openSheetInstead();
    }
  };
  const dispatch = useAppDispatch();
  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  // SmartBiz: phones (iOS and Android) share the plain header above the list.
  const hasOverlayHeader = sideTabBar !== null || (IOS_DESIGN && isSplit);
  const scrollEdge = useScrollEdge();
  const [headerHeight, setHeaderHeight] = useState(0);
  // SmartBiz: cards sit on the grey canvas, like the web dashboard.
  const pageBackground = !isSplit ? 'bg-gray-50' : 'bg-white';
  const savedAvailabilityStatus =
    (useSelector(selectCurrentUserAvailability) as AvailabilityStatus) || 'offline';
  const [pendingAvailability, setPendingAvailability] = useState<AvailabilityStatus | null>(null);
  const availabilityStatus = pendingAvailability ?? savedAvailabilityStatus;

  // const { bottom } = useSafeAreaInsets();

  const [showWidget, toggleWidget] = useState(false);
  const user = useSelector(selectUser);
  const {
    name,
    email,
    avatar_url: avatarUrl,
    identifier_hash: identifierHash,
    account_id: activeAccountId,
  } = user || {};

  // Refetch when the active account changes; notification settings are account-scoped.
  useEffect(() => {
    dispatch(settingsActions.getNotificationSettings());
  }, [dispatch, activeAccountId]);

  const pushToken = useAppSelector(selectPushToken);

  const userPermissions = getUserPermissions(user, activeAccountId);

  const hasConversationPermission = CONVERSATION_PERMISSIONS.some(permission =>
    userPermissions.includes(permission),
  );

  const userDetails = {
    identifier: email,
    name,
    avatar_url: avatarUrl,
    email,
    identifier_hash: identifierHash,
  };

  const customAttributes = {
    originatedFrom: 'mobile-app',
    appName,
    appVersion: appVersionDetails,
    deviceId: DeviceInfo.getDeviceId(),
    packageName: appName,
    operatingSystem: Platform.OS, // android/ios
  };

  const serverVersion = useAppSelector(selectServerVersion);
  const chatwootVersion = useAppSelector(selectChatwootVersion);
  const hasVoiceInbox = useAppSelector(state => selectAllInboxes(state).some(isVoiceCallEnabled));
  const supportsWorkPreferences = useAppSelector(selectSupportsWorkPreferences);
  const showWorkPreferences = hasVoiceInbox && supportsWorkPreferences;
  const isOnline = availabilityStatus === 'online';
  const {
    preferences: workPreferences,
    isLocked: isWorkPreferenceLocked,
    toggle: toggleWorkPreference,
  } = useWorkPreferences();

  // SmartBiz: app and server versions; tap copies both for support.
  const appVersionLine = i18n.t('SETTINGS.APP_VERSION', {
    version: appVersion,
    build: buildNumber || '-',
  });
  const serverVersionLine = serverVersion.version
    ? i18n.t('SETTINGS.SERVER_VERSION', {
        version: serverVersion.version,
        build: serverVersion.build || '-',
      })
    : chatwootVersion
      ? i18n.t('SETTINGS.SERVER_VERSION_CHATWOOT', { version: chatwootVersion })
      : '';
  const copyVersions = () => {
    Clipboard.setString([appVersionLine, serverVersionLine].filter(Boolean).join(' | '));
    showToast({ message: i18n.t('SETTINGS.VERSION_COPIED') });
  };

  const accounts = useSelector(selectAccounts) || [];

  const activeAccountName = accounts.length
    ? accounts.find((account: Account) => account.id === activeAccountId)?.name || ''
    : '';

  const enableAccountSwitch = accounts.length > 1;

  const activeLocale = useSelector(selectLocale);
  const {
    userAvailabilityStatusSheetRef,
    languagesModalSheetRef,
    notificationPreferencesSheetRef,
    switchAccountSheetRef,
    debugActionsSheetRef,
  } = useRefsContext();

  const hapticSelection = useHaptic();

  const openSheet = () => {
    hapticSelection?.();
    userAvailabilityStatusSheetRef.current?.present();
  };

  const changeAvailabilityStatus = (updatedStatus: string) => {
    AnalyticsHelper.track(PROFILE_EVENTS.TOGGLE_AVAILABILITY_STATUS, {
      from: availabilityStatus,
      to: updatedStatus,
    });
    const payload = { profile: { availability: updatedStatus, account_id: activeAccountId } };
    setPendingAvailability(updatedStatus as AvailabilityStatus);
    // TODO: Fix this later
    // @ts-expect-error TODO: Fix typing for dispatch
    dispatch(authActions.updateAvailability(payload))
      .unwrap()
      .catch(() => showToast({ message: i18n.t('SETTINGS.AVAILABILITY_ERROR') }))
      .finally(() => setPendingAvailability(null));
  };

  const onChangeLanguage = (locale: string) => {
    dispatch(setLocale(locale));
  };

  const changeAccount = (accountId: number) => {
    if (!switchAccount(dispatch, accountId)) return;
    navigation.dispatch(StackActions.replace('Tab'));
  };

  useEffect(() => {
    userAvailabilityStatusSheetRef.current?.dismiss();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availabilityStatus]);

  useEffect(() => {
    languagesModalSheetRef.current?.dismiss();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocale]);

  const openHelpCenter = () => {
    openURL({ URL: HELP_CENTER_URL });
  };

  // SmartBiz: one test at a time; the server also allows one per 30 seconds.
  const pushTestSending = useRef(false);
  const sendPushTest = async () => {
    if (pushTestSending.current) return;
    pushTestSending.current = true;
    try {
      showToast({ message: await PushTestService.send() });
    } finally {
      pushTestSending.current = false;
    }
  };

  // const openSystemSettings = () => {
  //   if (Platform.OS === 'ios') {
  //     Linking.openURL('app-settings:');
  //   } else {
  //     Linking.openSettings();
  //   }
  // };

  const onClickLogout = useCallback(async () => {
    // Server hangup requires the current session.
    await dispatch(callActions.endLocalCalls()).catch(() => {});
    await AsyncStorage.removeItem('cwCookie');
    await RecentSearches.clearAll();
    await dispatch(settingsActions.removeDevice({ pushToken }));
    const voipToken = getVoipToken();
    if (voipToken) await dispatch(settingsActions.removeDevice({ pushToken: voipToken }));
    dispatch(logout());
  }, [dispatch, pushToken]);

  const availabilityList: GenericListType[] = [
    {
      hasChevron: true,
      title: i18n.t('SETTINGS.STATUS'),
      icon: <SwitchIcon />,
      subtitle: i18n.t(`AVAILABILITY.${availabilityStatus.toUpperCase()}`),
      subtitleType: 'light',
      isSelected: isSplit && pane === 'availability',
      onPressListItem: openPane('availability', openSheet),
    },
    {
      title: i18n.t('SETTINGS.RECEIVE_CONVERSATIONS'),
      icon: <ChatIcon />,
      checked: workPreferences.accepts_conversations,
      disabled: !showWorkPreferences,
      inactive: !isOnline,
      locked: isWorkPreferenceLocked('accepts_conversations'),
      onPressListItem: () => toggleWorkPreference('accepts_conversations'),
    },
    {
      title: i18n.t('SETTINGS.RECEIVE_VOICE_CALLS'),
      icon: <PhoneOutlineIcon stroke="#8690A3" />,
      checked: workPreferences.accepts_calls,
      disabled: !showWorkPreferences,
      inactive: !isOnline,
      locked: isWorkPreferenceLocked('accepts_calls'),
      onPressListItem: () => toggleWorkPreference('accepts_calls'),
    },
  ];

  const preferencesList: GenericListType[] = [
    {
      hasChevron: true,
      title: i18n.t('SETTINGS.APPEARANCE'),
      icon: <AppearanceIcon />,
      subtitle: i18n.t(`SETTINGS.APPEARANCE_${(appearance as Theme).toUpperCase()}`),
      subtitleType: 'light',
      isSelected: isSplit && pane === 'appearance',
      onPressListItem: openPane('appearance', () => appearanceSheetRef.current?.present()),
    },
    {
      hasChevron: true,
      title: i18n.t('SETTINGS.NOTIFICATIONS'),
      icon: <NotificationIcon />,
      subtitle: '',
      subtitleType: 'light',
      disabled: !hasConversationPermission,
      isSelected: isSplit && pane === 'notifications',
      onPressListItem: openPane('notifications', () =>
        notificationPreferencesSheetRef.current?.present(),
      ),
      // onPressListItem: openSystemSettings,
    },
    // SmartBiz: push self-test (web custom/docs/specs/push-test.md §4).
    {
      hasChevron: false,
      title: i18n.t('PUSH_TEST.SEND'),
      icon: <NotificationIcon />,
      subtitle: '',
      subtitleType: 'light',
      onPressListItem: sendPushTest,
    },
    {
      hasChevron: true,
      title: i18n.t('SETTINGS.CHANGE_LANGUAGE'),
      icon: <TranslateIcon />,
      subtitle: LANGUAGES[activeLocale as keyof typeof LANGUAGES],
      subtitleType: 'light',
      isSelected: isSplit && pane === 'language',
      onPressListItem: openPane('language', () => languagesModalSheetRef.current?.present()),
    },
    {
      hasChevron: enableAccountSwitch,
      title: i18n.t('SETTINGS.SWITCH_ACCOUNT'),
      icon: <SwitchIcon />,
      subtitle: activeAccountName,
      subtitleType: 'light',
      isSelected: isSplit && pane === 'account',
      onPressListItem: () => {
        if (enableAccountSwitch) {
          openPane('account', () => switchAccountSheetRef.current?.present())();
        }
      },
    },
  ];

  // SmartBiz: sales from chat (web custom/docs/specs/sales-report.md §7) and
  // comments (web custom/docs/specs/mobile-comments.md §3).
  const isSalesAvailable = useSalesAvailable();
  const isCommentsAvailable = useCommentsAvailable();
  const shopItems: (GenericListType | false)[] = [
    isSalesAvailable && {
      hasChevron: true,
      title: i18n.t('SALES.TITLE'),
      icon: <ShoppingBagIcon />,
      subtitle: '',
      subtitleType: 'light',
      onPressListItem: () => navigation.navigate('SalesReport' as never),
    },
    isCommentsAvailable && {
      hasChevron: true,
      title: i18n.t('COMMENTS.TITLE'),
      icon: <ChatIcon />,
      subtitle: '',
      subtitleType: 'light',
      onPressListItem: () => navigation.navigate('Comments' as never),
    },
  ];
  const shopList = shopItems.filter((item): item is GenericListType => !!item);

  // SmartBiz: only the support links that are set for this build.
  const supportItems: (GenericListType | false)[] = [
    !!HELP_CENTER_URL && {
      hasChevron: true,
      title: i18n.t('SETTINGS.READ_DOCS'),
      icon: <SwitchIcon />,
      subtitle: '',
      subtitleType: 'light',
      onPressListItem: openHelpCenter,
    },
    !!process.env.EXPO_PUBLIC_CHATWOOT_WEBSITE_TOKEN && {
      hasChevron: true,
      title: i18n.t('SETTINGS.CHAT_WITH_US'),
      icon: <ChatwootIcon />,
      subtitle: '',
      subtitleType: 'light',
      onPressListItem: () => toggleWidget(true),
    },
  ];
  const supportList = supportItems.filter((item): item is GenericListType => !!item);

  const listContent = (
    <SafeAreaView
      edges={
        hasOverlayHeader
          ? isSplit
            ? ['left', 'bottom']
            : ['left', 'right', 'bottom']
          : isSplit
            ? ['top', 'left', 'bottom']
            : undefined
      }
      style={tailwind.style('flex-1 font-inter-normal-20', pageBackground)}>
      <StatusBar
        translucent
        backgroundColor={tailwind.color('bg-white')}
        barStyle={tailwind.isDark ? 'light-content' : 'dark-content'}
      />
      {hasOverlayHeader ? null : <SettingsHeader />}
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={hasOverlayHeader ? scrollEdge.onScroll : undefined}
        scrollEventThrottle={16}
        scrollIndicatorInsets={hasOverlayHeader ? { top: headerHeight } : undefined}
        contentContainerStyle={tailwind.style(`pb-[${tabBarHeight - 1}px]`)}>
        {hasOverlayHeader ? <HeaderSpacer height={headerHeight} /> : null}
        <Animated.View style={tailwind.style('flex justify-center items-center pt-4 gap-4')}>
          <UserAvatar
            src={avatarUrl}
            name={name}
            status={availabilityStatus}
            parentsBackground={pageBackground}
          />
          <Animated.View style={tailwind.style('flex flex-col items-center gap-1')}>
            <Animated.Text style={tailwind.style('text-[22px] font-inter-580-24 text-gray-950')}>
              {name}
            </Animated.Text>
            <Animated.Text
              style={tailwind.style(
                'text-[15px] font-inter-420-20 leading-[17.25px] text-gray-900',
              )}>
              {email}
            </Animated.Text>
          </Animated.View>
        </Animated.View>
        <Animated.View style={tailwind.style('pt-6')}>
          <SettingsList sectionTitle={i18n.t('SETTINGS.AVAILABILITY')} list={availabilityList} />
          {showWorkPreferences && !isOnline && <WorkPausedNote />}
        </Animated.View>
        <Animated.View style={tailwind.style('pt-6')}>
          <SettingsList sectionTitle={i18n.t('SETTINGS.PREFERENCES')} list={preferencesList} />
        </Animated.View>
        {shopList.length > 0 && (
          <Animated.View style={tailwind.style('pt-6')}>
            <SettingsList sectionTitle={i18n.t('SALES.SECTION')} list={shopList} />
          </Animated.View>
        )}
        <Animated.View style={tailwind.style('pt-6')}>
          {supportList.length > 0 && (
            <SettingsList sectionTitle={i18n.t('SETTINGS.SUPPORT')} list={supportList} />
          )}
        </Animated.View>
        <Animated.View style={tailwind.style('pt-6 mx-4')}>
          <Button
            variant="secondary"
            text={i18n.t('SETTINGS.LOGOUT')}
            isDestructive
            handlePress={onClickLogout}
          />
        </Animated.View>
        <Pressable
          style={tailwind.style('p-4 items-center gap-0.5')}
          onPress={copyVersions}
          onLongPress={() => debugActionsSheetRef.current?.present()}>
          <Text style={tailwind.style('text-sm font-inter-medium-24 text-gray-800')}>
            {appVersionLine}
          </Text>
          {serverVersionLine ? (
            <Text style={tailwind.style('text-xs text-gray-700')}>{serverVersionLine}</Text>
          ) : null}
        </Pressable>
      </Animated.ScrollView>
      {hasOverlayHeader ? (
        <ScrollEdgeHeader
          scrollY={scrollEdge.scrollY}
          onHeightChange={setHeaderHeight}
          insetSides={!isSplit}
          background={pageBackground}>
          <SettingsHeader />
        </ScrollEdgeHeader>
      ) : null}
      <Sheet ref={appearanceSheetRef} autoSize>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.APPEARANCE')} />
        <AppearancePicker />
      </Sheet>
      <Sheet ref={userAvailabilityStatusSheetRef} height={190}>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.SET_AVAILABILITY')} />
        <AvailabilityStatusList
          changeAvailabilityStatus={changeAvailabilityStatus}
          availabilityStatus={availabilityStatus}
        />
      </Sheet>
      <Sheet ref={languagesModalSheetRef} detents={[0.7]} scrollable>
        <ScrollView showsVerticalScrollIndicator={false}>
          <BottomSheetHeader headerText={i18n.t('SETTINGS.SET_LANGUAGE')} />
          <LanguageList onChangeLanguage={onChangeLanguage} currentLanguage={activeLocale} />
        </ScrollView>
      </Sheet>
      <Sheet ref={notificationPreferencesSheetRef} detents={[0.7]} scrollable>
        <ScrollView showsVerticalScrollIndicator={false}>
          <BottomSheetHeader headerText={i18n.t('SETTINGS.NOTIFICATION_PREFERENCES')} />
          <NotificationPreferences />
        </ScrollView>
      </Sheet>
      <Sheet ref={switchAccountSheetRef} detents={[0.5]}>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.SWITCH_ACCOUNT')} />
        <SwitchAccount
          currentAccountId={activeAccountId}
          changeAccount={changeAccount}
          accounts={accounts}
        />
      </Sheet>
      <Sheet ref={debugActionsSheetRef} detents={[0.36]}>
        <BottomSheetHeader headerText={i18n.t('SETTINGS.DEBUG_ACTIONS')} />
        <DebugActions />
      </Sheet>
      {!!process.env.EXPO_PUBLIC_CHATWOOT_WEBSITE_TOKEN &&
        !!process.env.EXPO_PUBLIC_CHATWOOT_BASE_URL &&
        !!showWidget && (
          <ChatWootWidget
            websiteToken={process.env.EXPO_PUBLIC_CHATWOOT_WEBSITE_TOKEN}
            locale="en"
            baseUrl={process.env.EXPO_PUBLIC_CHATWOOT_BASE_URL}
            closeModal={() => toggleWidget(false)}
            isModalVisible={showWidget}
            user={userDetails}
            customAttributes={customAttributes}
          />
        )}
    </SafeAreaView>
  );

  const titleFor = (p: SettingsPane) =>
    ({
      appearance: i18n.t('SETTINGS.APPEARANCE'),
      availability: i18n.t('SETTINGS.SET_AVAILABILITY'),
      notifications: i18n.t('SETTINGS.NOTIFICATION_PREFERENCES'),
      language: i18n.t('SETTINGS.SET_LANGUAGE'),
      account: i18n.t('SETTINGS.SWITCH_ACCOUNT'),
    })[p];

  const renderPaneCard = (p: SettingsPane) => (
    <View style={tailwind.style('rounded-[13px] bg-white overflow-hidden')}>
      {p === 'appearance' ? <AppearancePicker /> : null}
      {p === 'availability' ? (
        <AvailabilityStatusList
          changeAvailabilityStatus={changeAvailabilityStatus}
          availabilityStatus={availabilityStatus}
        />
      ) : null}
      {p === 'notifications' ? <NotificationPreferences /> : null}
      {p === 'language' ? (
        <LanguageList onChangeLanguage={onChangeLanguage} currentLanguage={activeLocale} />
      ) : null}
      {p === 'account' ? (
        <SwitchAccount
          currentAccountId={activeAccountId}
          changeAccount={changeAccount}
          accounts={accounts}
        />
      ) : null}
    </View>
  );

  // One tree so folding doesn't remount.
  return (
    <View style={tailwind.style('flex-1 flex-row bg-white')}>
      <View
        style={
          isSplit ? { width: Math.max(320, Math.round(width * 0.4)) } : tailwind.style('flex-1')
        }>
        {listContent}
      </View>
      {isSplit ? (
        <>
          <View style={tailwind.style('w-[1px] bg-blackA-A3')} />
          <SafeAreaView
            edges={['top', 'right', 'bottom']}
            style={tailwind.style('flex-1 bg-gray-50')}>
            <PaneHeader title={titleFor(pane)} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={tailwind.style('px-4 pt-2', `pb-[${tabBarHeight}px]`)}>
              {renderPaneCard(pane)}
            </ScrollView>
          </SafeAreaView>
        </>
      ) : null}
    </View>
  );
};

export default SettingsScreen;
