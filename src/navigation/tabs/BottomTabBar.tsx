import { useTailwind } from '@/theme/useTailwind';
import React, { PropsWithChildren } from 'react';
import { Platform, Pressable } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
} from 'react-native-reanimated';
import { BlurView, BlurViewProps } from '@react-native-community/blur';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { selectCurrentState } from '@/store/conversation/conversationHeaderSlice';

import {
  ConversationIconFilled,
  ConversationIconOutline,
  InboxIconFilled,
  InboxIconOutline,
  SettingsIconFilled,
  SettingsIconOutline,
  NewChatIcon,
} from '@/svg-icons';
import {
  IOS_DESIGN,
  useHaptic,
  useScaleAnimation,
  useSideTabBarLayout,
  useTabBarHeight,
} from '@/utils';

import { TabParamList } from './AppTabs';
import { useAppSelector } from '@/hooks';
import { CapsuleFill } from './CapsuleFill';
import { SideToolbarSlot } from './SideToolbarSlot';
import i18n from '@/i18n';
import { selectUnreadNotifications } from '@/store/notification/notificationSelectors';

// SmartBiz: on Android phones the tabs sit in a floating white capsule, icons
// only, next to a "new conversation" button (iOS keeps its own capsule).
const ANDROID_FLOATING = Platform.OS === 'android';

const tabExitSpringConfig = { damping: 20, stiffness: 360, mass: 1 };
const tabEnterSpringConfig = { damping: 30, stiffness: 360, mass: 1 };

type TabBarIconsProps = {
  focused: boolean;
  route: RouteProp<TabParamList, keyof TabParamList>;
  compact?: boolean | number;
};

const TabBarIcons = ({ focused, route, compact }: TabBarIconsProps) => {
  switch (route.name) {
    case 'Conversations':
      return focused ? (
        <ConversationIconFilled compact={compact} />
      ) : (
        <ConversationIconOutline compact={compact} />
      );
    case 'Inbox':
      return focused ? (
        <InboxIconFilled compact={compact} />
      ) : (
        <InboxIconOutline compact={compact} />
      );
    case 'Settings':
      return focused ? (
        <SettingsIconFilled compact={compact} />
      ) : (
        <SettingsIconOutline compact={compact} />
      );
  }
};

type TabBarBackgroundProps = BlurViewProps &
  PropsWithChildren & { capsule?: boolean; capsuleRadius?: number };

const FLOATING_BAR_HEIGHT = 60;
const FLOATING_TAB_WIDTH = 76;
// Space between the floating bar and the bottom inset (Android).
export const ANDROID_BAR_GAP = 12;
const androidShadow = { elevation: 6, shadowColor: '#101828' };
const androidCapsuleStyle = (tailwind: ReturnType<typeof useTailwind>) => [
  tailwind.style(
    'flex-row items-center px-1.5 rounded-full bg-white border border-gray-300',
    `h-[${FLOATING_BAR_HEIGHT}px]`,
  ),
  androidShadow,
];

const useLiquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();

const capsuleShadow = useLiquidGlass
  ? null
  : {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowRadius: 12,
      shadowOpacity: 0.08,
    };

const capsuleBorder = useLiquidGlass ? '' : 'border border-blackA-A3';

const TabBarBackground = (props: TabBarBackgroundProps) => {
  const tailwind = useTailwind();
  const { children, style, blurAmount, blurType, capsule, capsuleRadius } = props;

  const currentState = useAppSelector(selectCurrentState);

  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  const sideExitDistance = sideTabBar
    ? (sideTabBar.offset + sideTabBar.width) * (sideTabBar.edge === 'right' ? 1 : -1)
    : 0;

  const derivedAnimatedState = useDerivedValue(() =>
    currentState === 'Select'
      ? withSpring(1, tabExitSpringConfig)
      : withSpring(0, tabEnterSpringConfig),
  );

  const animatedTabBarStyle = useAnimatedStyle(() => {
    return {
      transform: sideTabBar
        ? [
            {
              translateX: interpolate(derivedAnimatedState.value, [0, 1], [0, sideExitDistance]),
            },
          ]
        : [
            {
              translateY: interpolate(derivedAnimatedState.value, [0, 1], [0, tabBarHeight]),
            },
          ],
    };
  });

  // BlurView does not reliably apply flex/positioning styles under the New
  // Architecture, so the layout lives on a plain Animated.View and BlurView is
  // only an absolute-fill background behind the tab items.
  return Platform.OS === 'ios' ? (
    capsule ? (
      <Animated.View style={[style, animatedTabBarStyle, capsuleShadow]}>
        <CapsuleFill {...{ blurAmount, blurType }} radius={capsuleRadius} />
        {children}
      </Animated.View>
    ) : (
      <Animated.View style={[style, animatedTabBarStyle]}>
        <BlurView
          {...{ blurAmount, blurType }}
          style={tailwind.style('absolute inset-0 bg-white')}
        />
        {children}
      </Animated.View>
    )
  ) : (
    <Animated.View style={[style, animatedTabBarStyle]}>{children}</Animated.View>
  );
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TabItem = (props: any) => {
  const tailwind = useTailwind();
  const { handlers, animatedStyle } = useScaleAnimation();

  const { onPress, onLongPress, isFocused, options, route, vertical, floating, showDot } = props;
  const sideTabBar = useSideTabBarLayout();
  const buttonSize = sideTabBar?.buttonSize ?? 34;
  const sideIconSize = Math.round(24 * (sideTabBar?.iconScale ?? 1));

  const hitSlop = React.useMemo(
    () =>
      vertical
        ? { top: 4, left: 6, right: 6, bottom: 4 }
        : { top: 2, left: 10, right: 10, bottom: 10 },
    [vertical],
  );

  // Use stable object reference for accessibilityState when not focused
  const accessibilityState = React.useMemo(
    () => (isFocused ? { selected: true } : {}),
    [isFocused],
  );
  return (
    <Animated.View
      style={[
        tailwind.style(
          'justify-center items-center',
          vertical
            ? `h-[${buttonSize}px] w-[${buttonSize}px] rounded-full ${isFocused ? 'bg-blue-100' : 'bg-transparent'}`
            : floating
              ? `h-[48px] w-[${FLOATING_TAB_WIDTH}px] rounded-full ${isFocused ? 'bg-blue-100' : 'bg-transparent'}`
              : 'flex-1 bg-transparent',
        ),
        animatedStyle,
      ]}>
      <Pressable
        hitSlop={hitSlop}
        {...handlers}
        accessibilityRole="button"
        accessibilityState={accessibilityState}
        accessibilityLabel={options.tabBarAccessibilityLabel}
        testID={options.tabBarTestID}
        style={
          vertical
            ? tailwind.style(`h-[${buttonSize}px] w-[${buttonSize}px] items-center justify-center`)
            : floating
              ? tailwind.style(`h-[48px] w-[${FLOATING_TAB_WIDTH}px] items-center justify-center`)
              : undefined
        }
        onPress={onPress}
        onLongPress={onLongPress}>
        <TabBarIcons
          focused={isFocused}
          route={route}
          compact={vertical ? sideIconSize : floating ? 26 : undefined}
        />
        {showDot ? (
          <Animated.View
            style={tailwind.style(
              'absolute top-[9px] right-[22px] h-2.5 w-2.5 rounded-full bg-blue-700 border-2 border-white',
            )}
          />
        ) : null}
      </Pressable>
    </Animated.View>
  );
};

export const BottomTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const tailwind = useTailwind();
  const hapticSelection = useHaptic();
  const tabBarHeight = useTabBarHeight();
  const { bottom } = useSafeAreaInsets();
  const sideTabBar = useSideTabBarLayout();
  const floating = (IOS_DESIGN || ANDROID_FLOATING) && !sideTabBar;
  const hasUnreadInbox = useAppSelector(selectUnreadNotifications).length > 0;
  const openNewConversation = React.useCallback(() => {
    hapticSelection?.();
    navigation.navigate('NewConversation' as never);
  }, [hapticSelection, navigation]);

  // Memoize press handlers using useCallback
  const createPressHandler = React.useCallback(
    (route: { key: string; name: string; params?: object }, isFocused: boolean) => {
      return () => {
        hapticSelection?.();
        const event = navigation.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });

        if (!isFocused && !event.defaultPrevented) {
          navigation.navigate(route.name, route.params);
        }
      };
    },
    [hapticSelection, navigation],
  );

  // Memoize long press handler
  const createLongPressHandler = React.useCallback(
    (route: { key: string; name: string; params?: object }) => {
      return () => {
        navigation.emit({
          type: 'tabLongPress',
          target: route.key,
        });
      };
    },
    [navigation],
  );

  const tabItems = state.routes.map((route, index) => {
    const { options } = descriptors[route.key];
    const isFocused = state.index === index;

    return (
      <TabItem
        key={route.key}
        options={options}
        onPress={createPressHandler(route, isFocused)}
        onLongPress={createLongPressHandler(route)}
        route={route}
        isFocused={isFocused}
        vertical={!!sideTabBar}
        floating={floating}
        showDot={route.name === 'Inbox' && hasUnreadInbox && !isFocused}
      />
    );
  });

  return (
    <>
      <SideToolbarSlot />
      <TabBarBackground
        blurAmount={25}
        blurType={tailwind.isDark ? 'dark' : 'light'}
        capsule={!!sideTabBar || floating}
        capsuleRadius={
          floating ? FLOATING_BAR_HEIGHT / 2 : sideTabBar ? sideTabBar.width / 2 : undefined
        }
        style={Platform.select({
          ios: floating
            ? [
                tailwind.style(
                  'flex flex-row absolute self-center items-center px-1.5 rounded-full',
                  capsuleBorder,
                  `h-[${FLOATING_BAR_HEIGHT}px]`,
                ),
                { bottom: Math.max(bottom - 14, 12) },
              ]
            : sideTabBar
              ? [
                  tailwind.style(
                    'flex flex-col absolute items-center py-[3px] gap-1.5 rounded-full',
                    capsuleBorder,
                    `w-[${sideTabBar.width}px] bottom-[${bottom + 16}px]`,
                  ),
                  sideTabBar.edge === 'right'
                    ? { right: sideTabBar.offset }
                    : { left: sideTabBar.offset },
                ]
              : [
                  tailwind.style(
                    'flex flex-row absolute w-full bottom-0 pl-[72px] pr-[71px] pt-[11px] pb-8 bg-[#00000009]',
                    `h-[${tabBarHeight}px]`,
                  ),
                ],
          android: sideTabBar
            ? [
                tailwind.style(
                  'flex flex-col absolute items-center py-[3px] gap-1.5 rounded-full bg-white',
                  `w-[${sideTabBar.width}px] bottom-[${bottom + 16}px]`,
                ),
                sideTabBar.edge === 'right'
                  ? { right: sideTabBar.offset }
                  : { left: sideTabBar.offset },
              ]
            : [
                tailwind.style('flex flex-row absolute self-center items-center gap-3'),
                { bottom: bottom + ANDROID_BAR_GAP },
              ],
        })}>
        {!sideTabBar && !floating && (
          <Animated.View style={tailwind.style('absolute inset-0 h-[1px] bg-gray-300')} />
        )}
        {Platform.OS === 'android' && !sideTabBar ? (
          <>
            <Animated.View style={androidCapsuleStyle(tailwind)}>{tabItems}</Animated.View>
            <Pressable
              onPress={openNewConversation}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('NEW_CONVERSATION.TITLE')}
              style={({ pressed }) => [
                tailwind.style(
                  `h-[${FLOATING_BAR_HEIGHT}px] w-[${FLOATING_BAR_HEIGHT}px] items-center justify-center rounded-[20px]`,
                  pressed ? 'bg-blue-800' : 'bg-blue-700',
                ),
                androidShadow,
              ]}>
              <Animated.View style={tailwind.style('h-7 w-7')}>
                <NewChatIcon />
              </Animated.View>
            </Pressable>
          </>
        ) : (
          tabItems
        )}
      </TabBarBackground>
    </>
  );
};
