import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import i18n from '@/i18n';
import { PinMark } from '../PinMark';

// SmartBiz: pinned chats (custom/docs/specs/mobile-chat-parity.md §3.2.2).
jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ style: () => ({}) }) }));

const render = (props: React.ComponentProps<typeof PinMark>) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<PinMark {...props} />);
  });
  return r;
};
const teamPin = { pinnedBy: { id: 2, name: 'cs' }, pinnedAt: 3 };

describe('PinMark', () => {
  beforeAll(() => {
    i18n.locale = 'th';
  });
  afterAll(() => {
    i18n.locale = 'en';
  });

  it('shows 📌 for a team pin, even when also pinned for me', () => {
    const text = render({ teamPin, myPin: { pinnedAt: 1 } }).root.findByType(Text);
    expect(text.props.children).toBe('📌');
    expect(text.props.accessibilityLabel).toBe('ปักหมุดให้ทั้งทีม');
  });

  it('shows 📍 for my pin', () => {
    const text = render({ teamPin: null, myPin: { pinnedAt: 1 } }).root.findByType(Text);
    expect(text.props.children).toBe('📍');
    expect(text.props.accessibilityLabel).toBe('ปักหมุดสำหรับฉัน');
  });

  it('shows nothing when not pinned or on an older server', () => {
    expect(render({ teamPin: null, myPin: null }).toJSON()).toBeNull();
    expect(render({}).toJSON()).toBeNull();
  });
});
