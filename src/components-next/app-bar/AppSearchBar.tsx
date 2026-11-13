import React, { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useTailwind } from '@/theme/useTailwind';
import { useAppSelector } from '@/hooks';
import { selectUser } from '@/store/auth/authSelectors';
import { Icon } from '@/components-next/common/icon';
import { Avatar } from '@/components-next/common/avatar/Avatar';
import { SearchIcon } from '@/svg-icons';
import i18n from '@/i18n';

type AppSearchBarProps = {
  /** Opens the search screen. */
  onSearch: () => void;
  /** Icon buttons shown inside the bar, before the profile avatar. */
  actions?: ReactNode;
};

// SmartBiz: rounded search field at the top of the main lists, with the screen
// actions and the signed-in user's avatar (opens Settings) inside it.
export const AppSearchBar = ({ onSearch, actions }: AppSearchBarProps) => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const user = useAppSelector(selectUser);

  return (
    <View
      style={tailwind.style('mx-4 h-12 flex-row items-center rounded-full bg-gray-100 pl-4 pr-2')}>
      <Pressable
        onPress={onSearch}
        accessibilityRole="search"
        accessibilityLabel={i18n.t('CONVERSATION.HEADER.SEARCH')}
        style={tailwind.style('flex-1 h-12 flex-row items-center gap-3')}>
        <Icon size={20} icon={<SearchIcon stroke={tailwind.color('text-gray-900')} />} />
        <Text
          numberOfLines={1}
          style={tailwind.style(
            'flex-1 text-base leading-[22px] font-inter-normal-20 text-gray-900',
          )}>
          {i18n.t('CONVERSATION.HEADER.SEARCH_PLACEHOLDER')}
        </Text>
      </Pressable>
      {actions ? (
        <View style={tailwind.style('flex-row items-center gap-1')}>{actions}</View>
      ) : null}
      <Pressable
        onPress={() => navigation.navigate('Settings' as never)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={i18n.t('FOOTER.SETTINGS')}
        style={tailwind.style('ml-1 h-10 w-10 items-center justify-center')}>
        <Avatar
          size="xl"
          name={user?.available_name || user?.name || ''}
          src={user?.avatar_url ? { uri: user.avatar_url } : undefined}
        />
      </Pressable>
    </View>
  );
};

type AppBarIconButtonProps = {
  icon: ReactNode;
  onPress?: () => void;
  accessibilityLabel: string;
  showBadge?: boolean;
};

export const AppBarIconButton = ({
  icon,
  onPress,
  accessibilityLabel,
  showBadge,
}: AppBarIconButtonProps) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={tailwind.style('h-10 w-10 items-center justify-center rounded-full')}>
      <Icon size={22} icon={icon} />
      {showBadge ? (
        <View style={tailwind.style('absolute top-2 right-2 h-2 w-2 rounded-full bg-blue-700')} />
      ) : null}
    </Pressable>
  );
};

type AppBarTitleProps = {
  title: string;
  right?: ReactNode;
};

// Left-aligned page title under the search bar.
export const AppBarTitle = ({ title, right }: AppBarTitleProps) => {
  const tailwind = useTailwind();
  return (
    <View
      style={tailwind.style('flex-row items-center justify-between px-4 pt-4 pb-2 min-h-[56px]')}>
      <Text
        numberOfLines={1}
        accessibilityRole="header"
        style={tailwind.style(
          'flex-1 text-[22px] leading-[30px] font-inter-semibold-20 text-gray-950',
        )}>
        {title}
      </Text>
      {right}
    </View>
  );
};

type AppBarChipProps = {
  label: string;
  icon?: ReactNode;
  onPress: () => void;
  active?: boolean;
};

// Outlined pill button next to a page title.
export const AppBarChip = ({ label, icon, onPress, active }: AppBarChipProps) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) =>
        tailwind.style(
          'h-9 flex-row items-center gap-1.5 rounded-[10px] border px-3',
          active ? 'border-blue-700 bg-blue-100' : 'border-gray-400 bg-white',
          pressed ? 'bg-blue-100' : '',
        )
      }>
      {icon ? <Icon size={18} icon={icon} /> : null}
      <Text
        numberOfLines={1}
        style={tailwind.style('text-sm leading-[20px] font-inter-medium-24 text-blue-700')}>
        {label}
      </Text>
    </Pressable>
  );
};
