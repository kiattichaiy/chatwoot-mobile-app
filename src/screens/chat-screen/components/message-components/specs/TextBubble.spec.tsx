import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { Message } from '@/types';
import { TextBubble } from '../TextBubble';

// SmartBiz: auto-translated customer messages (custom/docs/specs/mobile-chat-parity.md §3.7.3).
const mockState = {
  autoTranslate: { enabled: true, stopped: false, pending: {} as Record<number, boolean> },
};
jest.mock('@/hooks', () => ({
  useAppSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));
jest.mock('react-native-reanimated', () => {
  const { View, Text } = jest.requireActual('react-native');
  return { __esModule: true, default: { View, Text } };
});
jest.mock('../MarkdownBubble', () => ({ MarkdownBubble: 'MarkdownBubble' }));
jest.mock('../EmailMeta', () => ({ EmailMeta: () => null }));
jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ style: () => ({}) }) }));
jest.mock('@/i18n', () => ({ locale: 'th', t: (key: string) => key }));

const render = (fields: Record<string, unknown>) => {
  const item = {
    id: 7,
    content: 'Bonjour',
    private: false,
    contentAttributes: {},
    ...fields,
  } as unknown as Message;
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<TextBubble item={item} variant="user" />);
  });
  return r;
};
const shown = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findByType('MarkdownBubble' as unknown as React.ElementType).props.messageContent;
const labels = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(
      node =>
        typeof node.type === 'string' &&
        typeof node.props.children === 'string' &&
        String(node.props.children).startsWith('CONVERSATION.'),
    )
    .map(node => node.props.children);

describe('TextBubble', () => {
  beforeEach(() => {
    mockState.autoTranslate.pending = {};
  });

  it('shows the original with "translating…" while the translation is on its way', () => {
    mockState.autoTranslate.pending = { 7: true };
    const r = render({});
    expect(shown(r)).toBe('Bonjour');
    expect(labels(r)).toContain('CONVERSATION.AUTO_TRANSLATE.WAITING');
  });

  it('shows the translation first, with "view original"', () => {
    mockState.autoTranslate.pending = { 7: true };
    const r = render({ contentAttributes: { translations: { th: 'สวัสดี' } } });
    expect(shown(r)).toBe('สวัสดี');
    expect(labels(r)).toEqual(['CONVERSATION.VIEW_ORIGINAL']);
  });

  it('stops waiting when the translation failed', () => {
    mockState.autoTranslate.pending = { 7: true };
    const r = render({ contentAttributes: { translationFailed: true } });
    expect(labels(r)).not.toContain('CONVERSATION.AUTO_TRANSLATE.WAITING');
  });

  it('shows nothing extra for a message not asked for', () => {
    expect(labels(render({}))).toEqual([]);
  });
});
