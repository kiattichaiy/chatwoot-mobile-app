import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Animated from 'react-native-reanimated';

import i18n from 'i18n';
import { IOS_DESIGN, useIsSplitLayout, useSideTabBarLayout } from '@/utils';
import { AppBarTitle } from '@/components-next/app-bar';

export const SettingsHeader = () => {
  const tailwind = useTailwind();
  const sideTabBar = useSideTabBarLayout();
  const isSplit = useIsSplitLayout();

  if (sideTabBar || (IOS_DESIGN && isSplit)) {
    return (
      <Animated.View style={{ paddingTop: sideTabBar?.contentTopPadding ?? 0 }}>
        <Animated.View style={tailwind.style('flex flex-row items-center px-4 pt-1 pb-3')}>
          <Animated.View style={tailwind.style('w-24 h-9')} />
          <Animated.Text
            numberOfLines={1}
            accessibilityRole="header"
            style={tailwind.style(
              'flex-1 text-[17px] text-center leading-[22px] tracking-[0.32px] font-inter-medium-24 text-gray-950',
            )}>
            {i18n.t('SETTINGS.HEADER_TITLE')}
          </Animated.Text>
          <Animated.View style={tailwind.style('w-24 h-9')} />
        </Animated.View>
      </Animated.View>
    );
  }

  // SmartBiz: left-aligned page title like the conversation and inbox lists.
  return (
    <Animated.View style={tailwind.style('pt-2')}>
      <AppBarTitle title={i18n.t('SETTINGS.HEADER_TITLE')} />
    </Animated.View>
  );
};
