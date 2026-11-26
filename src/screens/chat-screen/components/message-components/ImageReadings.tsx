// SmartBiz: what the AI read in customer images, under the images like the web's ImageReadings
// (custom/docs/specs/mobile-chat-parity.md §3.5, ai-image-understanding.md §5 "Agents").
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ATTACHMENT_TYPES, MESSAGE_VARIANTS } from '@/constants';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import type { ImageMetadata } from '@/types';

type ImageReadingsProps = { attachments: ImageMetadata[]; variant: string };

export const ImageReadings = ({ attachments, variant }: ImageReadingsProps) => {
  const tailwind = useTailwind();
  const [openTexts, setOpenTexts] = useState<Record<number, boolean>>({});
  const readings = attachments.filter(
    attachment => attachment.fileType === ATTACHMENT_TYPES.IMAGE && attachment.imageDescription,
  );
  if (readings.length === 0) return null;

  const textColor = variant === MESSAGE_VARIANTS.AGENT ? 'text-white' : 'text-gray-700';
  const toggleText = (id: number) => setOpenTexts(open => ({ ...open, [id]: !open[id] }));

  return (
    <View style={tailwind.style('gap-1 mt-1')}>
      {readings.map(attachment => (
        <View key={attachment.id}>
          <Text selectable style={tailwind.style('text-xs font-inter-420-20', textColor)}>
            {'✨ '}
            {i18n.t('CONVERSATION.IMAGE_READING.CAPTION', { text: attachment.imageDescription })}
          </Text>
          {attachment.imageText ? (
            <>
              <Pressable
                onPress={() => toggleText(attachment.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: !!openTexts[attachment.id] }}
                hitSlop={8}>
                <Text style={tailwind.style('text-xs font-inter-medium-24 underline', textColor)}>
                  {i18n.t(
                    openTexts[attachment.id]
                      ? 'CONVERSATION.IMAGE_READING.HIDE_TEXT'
                      : 'CONVERSATION.IMAGE_READING.SHOW_TEXT',
                  )}
                </Text>
              </Pressable>
              {openTexts[attachment.id] ? (
                <Text selectable style={tailwind.style('text-xs font-inter-420-20', textColor)}>
                  {attachment.imageText}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>
      ))}
    </View>
  );
};
