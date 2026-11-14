import { ActivityIndicator, StatusBar, Pressable, TextInput, View } from 'react-native';

import { Icon } from '@/components-next';
import { ChevronLeft, CloseIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { IOS_DESIGN, useIsSplitLayout } from '@/utils';
import i18n from 'i18n';
import { IOSSearchHeader } from './IOSSearchHeader';

export interface SearchHeaderProps {
  searchText: string;
  isLoading: boolean;
  onSearchChange: (text: string) => void;
  onClear: () => void;
  onBackPress: () => void;
}

export function SearchHeader(props: SearchHeaderProps) {
  const tailwind = useTailwind();
  const isSplit = useIsSplitLayout();
  const { searchText, isLoading, onSearchChange, onClear, onBackPress } = props;
  return (
    <>
      <StatusBar
        translucent
        backgroundColor={tailwind.color('bg-white')}
        barStyle={tailwind.isDark ? 'light-content' : 'dark-content'}
      />
      {IOS_DESIGN && isSplit ? (
        <IOSSearchHeader {...props} />
      ) : (
        // SmartBiz: the same rounded field as the app bar, with back inside it.
        <View style={tailwind.style('pt-2 pb-2')}>
          <View
            style={tailwind.style(
              'mx-4 h-12 flex-row items-center rounded-full bg-gray-100 pl-1 pr-2',
            )}>
            <Pressable
              hitSlop={8}
              onPress={onBackPress}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
              style={tailwind.style('h-10 w-10 items-center justify-center')}>
              <Icon icon={<ChevronLeft />} size={22} />
            </Pressable>
            <TextInput
              autoFocus
              value={searchText}
              onChangeText={onSearchChange}
              placeholder={i18n.t('SEARCH.PLACEHOLDER')}
              placeholderTextColor={tailwind.color('text-gray-800')}
              autoCapitalize="none"
              returnKeyType="search"
              style={tailwind.style(
                'flex-1 h-12 px-1 py-0 text-base font-inter-normal-20 text-gray-950',
              )}
            />
            {isLoading ? (
              <ActivityIndicator size="small" style={tailwind.style('mx-2')} />
            ) : searchText ? (
              <Pressable
                onPress={onClear}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={i18n.t('SEARCH.CLEAR_ALL')}
                style={tailwind.style('h-10 w-10 items-center justify-center')}>
                <Icon size={18} icon={<CloseIcon />} />
              </Pressable>
            ) : null}
          </View>
        </View>
      )}
    </>
  );
}
