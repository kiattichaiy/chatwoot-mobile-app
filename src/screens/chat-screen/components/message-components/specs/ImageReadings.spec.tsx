import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import type { ImageMetadata } from '@/types';
import { ImageReadings } from '../ImageReadings';

// SmartBiz: what the AI read in customer images (custom/docs/specs/mobile-chat-parity.md §3.5).
jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ style: () => ({}) }) }));
jest.mock('@/i18n', () => ({
  t: (key: string, options?: { text?: string }) => (options?.text ? `${key}:${options.text}` : key),
}));

const image = (fields: Partial<ImageMetadata> & Record<string, unknown>) =>
  ({ id: 1, fileType: 'image', dataUrl: 'https://x/1.jpg', ...fields }) as unknown as ImageMetadata;
const render = (attachments: ImageMetadata[]) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<ImageReadings attachments={attachments} variant="user" />);
  });
  return r;
};
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAllByType(Text).map(node => [node.props.children].flat().join(''));
const toggle = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAll(node => node.props.accessibilityRole === 'button' && !!node.props.onPress)[0];

describe('ImageReadings', () => {
  it('shows what the AI saw under the image', () => {
    const r = render([image({ imageDescription: 'สลิปโอนเงิน 500 บาท', imageText: '' })]);
    expect(texts(r)).toEqual(['✨ CONVERSATION.IMAGE_READING.CAPTION:สลิปโอนเงิน 500 บาท']);
  });

  it('toggles the text found in the image, which can be copied', () => {
    const r = render([image({ imageDescription: 'ใบเสร็จ', imageText: 'TOTAL 500' })]);
    expect(texts(r)).toContain('CONVERSATION.IMAGE_READING.SHOW_TEXT');
    expect(texts(r)).not.toContain('TOTAL 500');

    act(() => toggle(r).props.onPress());
    expect(texts(r)).toContain('CONVERSATION.IMAGE_READING.HIDE_TEXT');
    const text = r.root.findAllByType(Text).find(node => node.props.children === 'TOTAL 500');
    expect(text?.props.selectable).toBe(true);

    act(() => toggle(r).props.onPress());
    expect(texts(r)).not.toContain('TOTAL 500');
  });

  it('shows nothing for images the AI has not read and for other files', () => {
    expect(
      render([image({}), image({ fileType: 'file', imageDescription: 'x' })]).toJSON(),
    ).toBeNull();
  });
});
