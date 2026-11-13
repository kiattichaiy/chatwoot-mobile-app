import { useTailwind } from '@/theme/useTailwind';
import React, { useMemo } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import Clipboard from '@react-native-clipboard/clipboard';
import * as Sentry from '@sentry/react-native';

import { CaretRight } from '@/svg-icons';
import { AttributeListType } from '@/types';
import { Icon } from '@/components-next/common';
import { showToast } from '@/utils/toastUtils';
import { formatAttributeValue } from '@/utils/attributeUtils';
import { expandTabs } from '@/utils/expandTabs';
import { IOS_DESIGN } from '@/utils';
import { useIsInDetailPane } from '@/navigation/split/SplitViewContext';

type AttributeItemProps = {
  listItem: AttributeListType;
  index: number;
  isLastItem: boolean;
};

const AttributeItem = (props: AttributeItemProps) => {
  const tailwind = useTailwind();
  const { listItem, index, isLastItem } = props;

  const handlePress = () => {
    if (formattedValue) {
      try {
        Clipboard.setString(formattedValue);
        showToast({ message: `${listItem.title} copied to clipboard` });
      } catch (error) {
        Sentry.captureException(error);
      }
    }
  };

  const formattedDate = useMemo(() => {
    return listItem.subtitle ? new Date(listItem.subtitle).toLocaleDateString() : '';
  }, [listItem.subtitle]);

  const formattedValue = useMemo(() => {
    if (listItem.type === 'date') {
      return formattedDate;
    }
    if (listItem.type === 'checkbox') {
      return listItem.subtitle ? 'Yes' : 'No';
    }
    return formatAttributeValue(listItem.subtitle);
  }, [listItem.type, listItem.subtitle, formattedDate]);

  return (
    <Pressable
      onPress={handlePress}
      key={index}
      style={({ pressed }) => [
        tailwind.style(
          pressed ? 'bg-gray-100' : '',
          index === 0 ? 'rounded-t-[14px]' : '',
          isLastItem ? 'rounded-b-[14px]' : '',
        ),
      ]}>
      <Animated.View style={tailwind.style('flex flex-row items-center px-3')}>
        {listItem.icon ? (
          <Animated.View>
            <Icon icon={listItem.icon} size={24} />
          </Animated.View>
        ) : null}
        <Animated.View
          style={tailwind.style(
            'flex-1 flex-row items-center justify-between py-[11px]',
            listItem.icon ? 'ml-3' : '',
            !isLastItem ? 'border-b-[1px] border-b-gray-300' : '',
          )}>
          <Animated.View>
            <Animated.Text
              style={tailwind.style(
                // SmartBiz web table: muted label column, dark value column.
                'text-sm font-inter-medium-24 leading-[20px] tracking-[0.16px] text-gray-900',
              )}>
              {listItem.title}
            </Animated.Text>
          </Animated.View>
          <Animated.View style={tailwind.style('flex flex-row items-center max-w-[200px]')}>
            <Animated.Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={tailwind.style(
                'text-sm font-inter-normal-20 leading-[20px] tracking-[0.16px] overflow-hidden',
                listItem.subtitleType === 'light' ? 'text-gray-900' : 'text-gray-950',
                listItem.type === 'link' ? 'text-blue-700' : '',
              )}>
              {expandTabs(formattedValue)}
            </Animated.Text>
            {listItem.hasChevron ? <Icon icon={<CaretRight />} size={20} /> : null}
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
};

type AttributeListProps = {
  sectionTitle?: string;
  list: AttributeListType[];
};
export const AttributeList = (props: AttributeListProps) => {
  const tailwind = useTailwind();
  const isInPane = useIsInDetailPane() || IOS_DESIGN;
  const { list, sectionTitle } = props;
  // Rows without a value are left out first, so the last visible row gets the
  // rounded corners and no divider.
  const visibleList = list.filter(
    listItem => !listItem.disabled && listItem.subtitle !== undefined && listItem.subtitle !== null,
  );

  return (
    <Animated.View>
      {sectionTitle ? (
        <Animated.View style={tailwind.style('pl-5 pb-2')}>
          <Animated.Text
            style={tailwind.style(
              'text-xs font-inter-580-24 leading-[16px] tracking-[0.6px] uppercase text-gray-900',
            )}>
            {sectionTitle}
          </Animated.Text>
        </Animated.View>
      ) : null}
      <Animated.View
        style={[
          tailwind.style('rounded-[14px] mx-4 bg-white border border-gray-300'),
          isInPane ? null : styles.listShadow,
        ]}>
        {visibleList.map((listItem, index) => (
          <AttributeItem
            key={index}
            {...{ listItem, index }}
            isLastItem={index === visibleList.length - 1}
          />
        ))}
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  listShadow:
    Platform.select({
      ios: {
        shadowColor: '#00000040',
        shadowOffset: { width: 0, height: 0.15 },
        shadowRadius: 2,
        shadowOpacity: 0.35,
        elevation: 2,
      },
      android: {
        elevation: 1,
      },
    }) || {}, // Add fallback empty object
});
