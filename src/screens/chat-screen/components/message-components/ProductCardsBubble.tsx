// Cards messages (product cards from SmartBiz, or Chatwoot bot cards): one row per
// card with its image, name and price, and a link when the card has one.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { useTailwind } from '@/theme/useTailwind';
import { MESSAGE_VARIANTS } from '@/constants';
import { ShoppingBagIcon } from '@/svg-icons';
import i18n from '@/i18n';
import type { Message } from '@/types';
import { openURL } from '@/utils/urlUtils';
import { cardsOf } from './product-cards/productCards';
import { TextBubble } from './TextBubble';

type ProductCardsBubbleProps = {
  item: Message;
  variant: string;
};

export const ProductCardsBubble = ({ item, variant }: ProductCardsBubbleProps) => {
  const tailwind = useTailwind();
  const cards = cardsOf(item);
  if (cards.length === 0) return <TextBubble item={item} variant={variant} />;

  const onDark = variant === MESSAGE_VARIANTS.AGENT;
  const titleColor = onDark ? 'text-white' : 'text-gray-950';
  const subColor = onDark ? 'text-whiteA-A11' : 'text-gray-700';
  const linkColor = onDark ? 'text-white' : 'text-blue-800';
  const divider = onDark ? 'border-whiteA-A6' : 'border-blackA-A4';

  return (
    <View style={tailwind.style('min-w-[220px]')} testID="product-cards">
      {cards.map((card, index) => (
        <View
          key={card.key}
          style={tailwind.style(
            'flex-row items-center py-2',
            index > 0 ? `border-t ${divider}` : '',
          )}>
          {card.imageUrl ? (
            <Image
              source={{ uri: card.imageUrl }}
              contentFit="cover"
              style={tailwind.style('w-14 h-14 rounded-lg mr-3 bg-gray-100')}
            />
          ) : (
            <View
              style={tailwind.style(
                'w-14 h-14 rounded-lg mr-3 items-center justify-center',
                onDark ? 'bg-whiteA-A3' : 'bg-blackA-A3',
              )}>
              <ShoppingBagIcon />
            </View>
          )}
          <View style={tailwind.style('flex-1')}>
            <Text
              numberOfLines={2}
              style={tailwind.style('text-base font-inter-medium-24', titleColor)}>
              {card.title}
            </Text>
            {card.description !== '' && (
              <Text
                numberOfLines={2}
                style={tailwind.style('text-sm font-inter-normal-20', subColor)}>
                {card.description}
              </Text>
            )}
            {card.url && (
              <Pressable
                hitSlop={6}
                onPress={() => openURL({ URL: card.url as string })}
                testID={`product-card-link-${card.key}`}>
                <Text
                  style={tailwind.style('pt-1 text-sm font-inter-medium-24 underline', linkColor)}>
                  {i18n.t('CATALOG.VIEW_PRODUCT')}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      ))}
    </View>
  );
};
