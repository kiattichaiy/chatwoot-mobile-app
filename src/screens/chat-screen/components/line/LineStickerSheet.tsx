// SmartBiz: LINE sticker sheet (custom/docs/specs/mobile-chat-parity.md §3.4.2, line-stickers.md §3):
// one tab per package (icon = first sticker), a 4-column grid; one tap sends the sticker with the
// picked reply-to and closes the sheet. The typed text stays in the reply box.
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet } from '@/components-next/common/sheet/Sheet';
import { useRefsContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { selectUserId, selectUserName, selectUserThumbnail } from '@/store/auth/authSelectors';
import { conversationActions } from '@/store/conversation/conversationActions';
import { selectQuoteMessage, setQuoteMessage } from '@/store/conversation/sendMessageSlice';
import { useTailwind } from '@/theme/useTailwind';
import {
  STICKER_PACKAGES,
  stickerIds,
  stickerImageUrl,
  stickerMessage,
} from '@/utils/line/lineStickers';

export const LineStickerSheet = ({ conversationId }: { conversationId: number }) => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const { bottom } = useSafeAreaInsets();
  const { lineStickerSheetRef } = useRefsContext();
  const userId = useAppSelector(selectUserId);
  const userThumbnail = useAppSelector(selectUserThumbnail);
  const userName = useAppSelector(selectUserName);
  const quoteMessage = useAppSelector(selectQuoteMessage);
  const [packageIndex, setPackageIndex] = useState(0);
  const pkg = STICKER_PACKAGES[packageIndex];

  const send = (stickerId: string) => {
    dispatch(
      conversationActions.sendMessage(
        stickerMessage({
          conversationId,
          sender: { id: userId ?? 0, thumbnail: userThumbnail ?? '', name: userName ?? '' },
          sticker: { packageId: pkg.id, stickerId },
          inReplyTo: quoteMessage?.id,
        }),
      ),
    );
    dispatch(setQuoteMessage(null));
    lineStickerSheetRef.current?.dismiss();
  };

  return (
    <Sheet ref={lineStickerSheetRef} detents={[0.6]} scrollable>
      <View style={tailwind.style('flex-1')}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={tailwind.style('flex-grow-0 border-b border-gray-300')}
          contentContainerStyle={tailwind.style('px-2 py-2 gap-1')}>
          {STICKER_PACKAGES.map((item, index) => (
            <Pressable
              key={item.id}
              testID={`line-sticker-tab-${item.id}`}
              onPress={() => setPackageIndex(index)}
              accessibilityRole="tab"
              accessibilityLabel={item.name}
              accessibilityState={{ selected: index === packageIndex }}
              style={tailwind.style(
                'size-11 items-center justify-center rounded-lg',
                index === packageIndex ? 'bg-blue-100' : '',
              )}>
              <Image
                source={{ uri: stickerImageUrl(String(item.first)) }}
                style={tailwind.style('size-9')}
                contentFit="contain"
              />
            </Pressable>
          ))}
        </ScrollView>
        <ScrollView
          contentContainerStyle={[
            tailwind.style('flex-row flex-wrap px-2 pt-2'),
            { paddingBottom: bottom + 16 },
          ]}>
          {stickerIds(pkg).map(stickerId => (
            <Pressable
              key={stickerId}
              testID={`line-sticker-id-${stickerId}`}
              onPress={() => send(stickerId)}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CONVERSATION.LINE.SEND_STICKER')}
              style={tailwind.style('w-1/4 aspect-square p-1.5')}>
              <Image
                source={{ uri: stickerImageUrl(stickerId) }}
                style={tailwind.style('flex-1')}
                contentFit="contain"
              />
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Sheet>
  );
};
