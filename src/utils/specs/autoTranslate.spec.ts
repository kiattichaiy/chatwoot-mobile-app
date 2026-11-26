import { MESSAGE_TYPES } from '@/constants';
import type { Message } from '@/types';
import {
  MAX_IDS_PER_CALL,
  autoTranslateEnabled,
  idsToTranslate,
  isTranslatable,
  usesGoogle,
} from '../autoTranslate';

// SmartBiz: auto-translate of customer messages (custom/docs/specs/mobile-chat-parity.md §3.7).
const message = (fields: Record<string, unknown>) =>
  ({
    id: 1,
    messageType: MESSAGE_TYPES.INCOMING,
    contentType: 'text',
    content: 'Bonjour',
    private: false,
    contentAttributes: {},
    ...fields,
  }) as unknown as Message;

describe('autoTranslateEnabled', () => {
  const account = (features: Record<string, boolean>, settings: Record<string, unknown>) => ({
    features,
    settings,
  });

  it('is on with the feature, the setting and the AI provider', () => {
    expect(
      autoTranslateEnabled(
        account({ auto_translate: true, captain_tasks: true }, { auto_translate: true }),
        false,
      ),
    ).toBe(true);
  });

  it('needs the Google hook when Google is the provider', () => {
    const google = account(
      { auto_translate: true },
      { auto_translate: true, translation_provider: 'google_translate' },
    );
    expect(usesGoogle(google)).toBe(true);
    expect(autoTranslateEnabled(google, true)).toBe(true);
    expect(autoTranslateEnabled(google, false)).toBe(false);
  });

  it('is off without the feature, the setting or a usable provider', () => {
    expect(
      autoTranslateEnabled(account({ captain_tasks: true }, { auto_translate: true }), false),
    ).toBe(false);
    expect(
      autoTranslateEnabled(
        account({ auto_translate: true, captain_tasks: true }, { auto_translate: 'true' }),
        false,
      ),
    ).toBe(false);
    expect(
      autoTranslateEnabled(account({ auto_translate: true }, { auto_translate: true }), false),
    ).toBe(false);
    expect(autoTranslateEnabled({}, false)).toBe(false);
  });
});

describe('isTranslatable', () => {
  it('takes customer text and bot replies', () => {
    expect(isTranslatable(message({}))).toBe(true);
    expect(isTranslatable(message({ contentType: 'incoming_email' }))).toBe(true);
    expect(
      isTranslatable(
        message({ messageType: MESSAGE_TYPES.OUTGOING, sender: { type: 'captain_assistant' } }),
      ),
    ).toBe(true);
  });

  it('leaves agent replies, notes, cards, empty, deleted, html mail and unsent messages', () => {
    expect(
      isTranslatable(message({ messageType: MESSAGE_TYPES.OUTGOING, sender: { type: 'user' } })),
    ).toBe(false);
    expect(isTranslatable(message({ private: true }))).toBe(false);
    expect(isTranslatable(message({ contentType: 'cards' }))).toBe(false);
    expect(isTranslatable(message({ content: '' }))).toBe(false);
    expect(isTranslatable(message({ contentAttributes: { deleted: true } }))).toBe(false);
    expect(
      isTranslatable(
        message({ contentAttributes: { email: { htmlContent: { full: '<p>x</p>' } } } }),
      ),
    ).toBe(false);
    expect(isTranslatable(message({ id: 'temp-uuid' }))).toBe(false);
  });
});

describe('idsToTranslate', () => {
  it('asks once for each customer message without a translation in the agent language', () => {
    const messages = [
      message({ id: 1 }),
      message({ id: 2, contentAttributes: { translations: { th: 'สวัสดี' } } }),
      message({ id: 3, contentAttributes: { translations: { en: 'Hello' } } }),
      message({ id: 4 }),
      message({ id: 5, contentAttributes: { translationFailed: true } }),
    ];
    expect(idsToTranslate(messages, 'th', { 4: true })).toEqual([[1, 3]]);
  });

  it(`splits into calls of at most ${MAX_IDS_PER_CALL} ids`, () => {
    const messages = Array.from({ length: 450 }, (_, index) => message({ id: index + 1 }));
    expect(idsToTranslate(messages, 'th', {}).map(batch => batch.length)).toEqual([200, 200, 50]);
  });
});
