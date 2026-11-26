import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useMemo } from 'react';
import Animated from 'react-native-reanimated';

import { useConversationListStateContext } from '@/context';
import { IOS_DESIGN, useHaptic, useIsSplitLayout, useSideTabBarLayout } from '@/utils';
import { getFilteredConversations } from '@/store/conversation/conversationSelectors';
import { selectUserId } from '@/store/auth/authSelectors';
import { resetFilters, selectFilters } from '@/store/conversation/conversationFilterSlice';
import { filtersAppliedCount } from '@/utils/channelFilter';
import {
  clearSelection,
  selectAll,
  selectSelectedConversations,
} from '@/store/conversation/conversationSelectedSlice';
import { selectCurrentState, setCurrentState } from '@/store/conversation/conversationHeaderSlice';
import { ChannelChips, ConversationFilterBar } from '../conversation-filters';
import { ConversationHeaderPresenter } from './ConversationHeaderPresenter';

import { useAppDispatch, useAppSelector } from '@/hooks';
import { useNavigation } from '@react-navigation/native';
import { StackActions } from '@react-navigation/native';

export const ConversationHeader = () => {
  const tailwind = useTailwind();
  const currentState = useAppSelector(selectCurrentState);
  const sideTabBar = useSideTabBarLayout();
  const isSplit = useIsSplitLayout();

  const filters = useAppSelector(selectFilters);
  const dispatch = useAppDispatch();
  const userId = useAppSelector(selectUserId);
  const navigation = useNavigation();

  const { openedRowIndex } = useConversationListStateContext();

  const allConversations = useAppSelector(state =>
    getFilteredConversations(state, filters, userId),
  );

  const selectedConversations = useAppSelector(selectSelectedConversations);

  const isSelectedAll = useMemo(
    () => selectedConversations.length === allConversations.length,
    [selectedConversations, allConversations],
  );

  const hapticSuccess = useHaptic('success');

  useEffect(() => {
    if (currentState !== 'none') {
      openedRowIndex.value = -1;
    }
  }, [currentState, openedRowIndex]);

  const handleLeftIconPress = () => {
    if (currentState === 'Select') {
      if (isSelectedAll) {
        dispatch(clearSelection());
      } else {
        dispatch(selectAll(allConversations));
      }
    } else {
      // Navigate to search screen
      const pushToSearchScreen = StackActions.push('SearchScreen');
      navigation.dispatch(pushToSearchScreen);
    }
  };

  const handleRightIconPress = () => {
    if (currentState === 'Filter') {
      dispatch(setCurrentState('none'));
    } else if (currentState === 'Select') {
      dispatch(clearSelection());
      dispatch(setCurrentState('none'));
    } else {
      dispatch(setCurrentState('Filter'));
    }
  };

  const appliedCount = useMemo(() => filtersAppliedCount(filters), [filters]);

  const handleClearFilter = () => {
    hapticSuccess?.();
    dispatch(resetFilters());
  };

  return (
    <Animated.View
      style={[
        sideTabBar || (IOS_DESIGN && isSplit)
          ? tailwind.style('z-10')
          : tailwind.style('bg-white z-10'),
        { paddingTop: sideTabBar?.contentTopPadding ?? 0 },
      ]}>
      <ConversationHeaderPresenter
        currentState={currentState}
        isSelectedAll={isSelectedAll}
        selectedCount={selectedConversations.length}
        filtersAppliedCount={appliedCount}
        onLeftIconPress={handleLeftIconPress}
        onRightIconPress={handleRightIconPress}
        onClearFilter={handleClearFilter}
      />
      {currentState === 'Filter' ? <ConversationFilterBar /> : null}
      {/* SmartBiz: channel chips (custom/docs/specs/mobile-chat-parity.md §3.1). */}
      {currentState !== 'Select' ? <ChannelChips /> : null}
    </Animated.View>
  );
};
