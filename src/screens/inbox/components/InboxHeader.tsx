import { useTailwind } from '@/theme/useTailwind';
import React, { useMemo } from 'react';
import { StackActions, useNavigation } from '@react-navigation/native';
import Animated from 'react-native-reanimated';

import { Sheet } from '@/components-next/common/sheet/Sheet';
import { AppBarChip, AppBarIconButton, AppBarTitle, AppSearchBar } from '@/components-next/app-bar';
import { DoubleCheckIcon, InboxFilterIcon } from '@/svg-icons';
import { IOS_DESIGN, useIsSplitLayout, useSideTabBarLayout } from '@/utils';
import { InboxFilters } from './InboxFilters';
import { InboxSortMenu, useIsInboxSortChanged } from './InboxSortMenu';
import i18n from '@/i18n';
import { useRefsContext, useSideToolbar } from '@/context';
import {
  GlassCircleButton,
  LargeHeaderTitle,
  SideToolbarButton,
} from '@/components-next/side-toolbar';

type InboxHeaderProps = {
  markAllAsRead: () => void;
};

export const InboxHeader = (props: InboxHeaderProps) => {
  const tailwind = useTailwind();
  const { markAllAsRead } = props;
  const { inboxFiltersSheetRef } = useRefsContext();
  const handleToggleState = () => {
    inboxFiltersSheetRef.current?.present();
  };
  const navigation = useNavigation();
  const openSearch = () => navigation.dispatch(StackActions.push('SearchScreen'));

  const isSplit = useIsSplitLayout();
  const isSortChanged = useIsInboxSortChanged();
  const sideTabBar = useSideTabBarLayout();
  const actionItems = useMemo(
    () => (
      <>
        <SideToolbarButton
          icon={<DoubleCheckIcon stroke={tailwind.color('text-gray-950')} />}
          onPress={markAllAsRead}
          accessibilityLabel={i18n.t('NOTIFICATION.MARK_ALL')}
        />
        <InboxSortMenu>
          <SideToolbarButton
            icon={<InboxFilterIcon stroke={tailwind.color('text-gray-950')} />}
            showBadge={isSortChanged}
            accessibilityLabel={i18n.t('CONVERSATION.FILTERS.SORT_BY.TITLE')}
          />
        </InboxSortMenu>
      </>
    ),
    [markAllAsRead, isSortChanged, tailwind],
  );
  const isSideLayout = useSideToolbar(actionItems, !isSplit);

  return (
    <Animated.View style={[{ paddingTop: sideTabBar?.contentTopPadding ?? 0 }]}>
      {isSplit || (IOS_DESIGN && !isSideLayout) ? (
        <Animated.View style={tailwind.style('flex flex-row items-center px-4 pt-1 pb-3')}>
          <Animated.View style={tailwind.style('w-24 flex-row items-center')}>
            <GlassCircleButton
              icon={<DoubleCheckIcon stroke={tailwind.color('text-gray-950')} />}
              onPress={markAllAsRead}
              accessibilityLabel={i18n.t('NOTIFICATION.MARK_ALL')}
            />
          </Animated.View>
          <Animated.Text
            numberOfLines={1}
            style={tailwind.style(
              'flex-1 text-[17px] text-center leading-[22px] tracking-[0.32px] font-inter-medium-24 text-gray-950',
            )}>
            {i18n.t('NOTIFICATION.INBOX')}
          </Animated.Text>
          <Animated.View style={tailwind.style('w-24 flex-row items-center justify-end')}>
            <InboxSortMenu>
              <GlassCircleButton
                icon={<InboxFilterIcon stroke={tailwind.color('text-gray-950')} />}
                showBadge={isSortChanged}
                accessibilityLabel={i18n.t('CONVERSATION.FILTERS.SORT_BY.TITLE')}
              />
            </InboxSortMenu>
          </Animated.View>
        </Animated.View>
      ) : isSideLayout ? (
        <Animated.View style={tailwind.style('flex flex-row items-center px-4 pt-2 pb-3')}>
          <LargeHeaderTitle title={i18n.t('NOTIFICATION.INBOX')} />
        </Animated.View>
      ) : (
        // SmartBiz: rounded search bar + left-aligned title (Android phones).
        <Animated.View style={tailwind.style('pt-2')}>
          <AppSearchBar
            onSearch={openSearch}
            actions={
              <AppBarIconButton
                icon={<InboxFilterIcon stroke={tailwind.color('text-gray-950')} />}
                onPress={handleToggleState}
                accessibilityLabel={i18n.t('CONVERSATION.FILTERS.SORT_BY.TITLE')}
              />
            }
          />
          <AppBarTitle
            title={i18n.t('NOTIFICATION.INBOX')}
            right={
              <AppBarChip
                label={i18n.t('NOTIFICATION.MARK_ALL_SHORT')}
                icon={<DoubleCheckIcon stroke={tailwind.color('text-blue-700')} />}
                onPress={markAllAsRead}
              />
            }
          />
        </Animated.View>
      )}
      <Sheet ref={inboxFiltersSheetRef} height={160}>
        <InboxFilters />
      </Sheet>
    </Animated.View>
  );
};
