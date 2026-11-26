import type { Inbox } from '@/types/Inbox';
import { checkUploadSize, maxUploadSizeFor } from '../fileUploadLimits';

// SmartBiz: large files (custom/docs/specs/mobile-chat-parity.md §3.6, large-attachments.md).
const inbox = (channelType: string, medium = '') =>
  ({ id: 1, channelType, medium }) as unknown as Inbox;
const MB = 1024 * 1024;

describe('maxUploadSizeFor', () => {
  it('allows 95 MB where the channel has no cap of its own', () => {
    expect(maxUploadSizeFor({ inbox: inbox('Channel::Line'), mime: 'application/pdf' })).toBe(95);
    expect(maxUploadSizeFor({ inbox: inbox('Channel::Email'), mime: 'application/pdf' })).toBe(95);
    expect(maxUploadSizeFor({ inbox: inbox('Channel::WebWidget'), mime: 'image/png' })).toBe(95);
    expect(maxUploadSizeFor({ inbox: undefined, mime: 'image/png' })).toBe(95);
  });

  it('keeps Messenger images at 8 MB and lets other Messenger files go up to 95', () => {
    expect(maxUploadSizeFor({ inbox: inbox('Channel::FacebookPage'), mime: 'image/jpeg' })).toBe(8);
    expect(
      maxUploadSizeFor({ inbox: inbox('Channel::FacebookPage'), mime: 'application/pdf' }),
    ).toBe(95);
  });

  it('keeps the Instagram limits for Instagram chats of a Facebook Page', () => {
    expect(
      maxUploadSizeFor({
        inbox: inbox('Channel::FacebookPage'),
        mime: 'application/pdf',
        conversationType: 'instagram_direct_message',
      }),
    ).toBe(25);
  });

  it('uses the channel cap when it is lower than 95 MB', () => {
    expect(maxUploadSizeFor({ inbox: inbox('Channel::Whatsapp'), mime: 'image/jpeg' })).toBe(5);
    expect(maxUploadSizeFor({ inbox: inbox('Channel::Whatsapp'), mime: 'application/pdf' })).toBe(
      95,
    );
    expect(maxUploadSizeFor({ inbox: inbox('Channel::Tiktok'), mime: 'image/jpeg' })).toBe(3);
    expect(
      maxUploadSizeFor({ inbox: inbox('Channel::TwilioSms', 'whatsapp'), mime: 'image/jpeg' }),
    ).toBe(5);
  });

  it('allows 95 MB in private notes, which never reach the channel', () => {
    expect(
      maxUploadSizeFor({
        inbox: inbox('Channel::FacebookPage'),
        mime: 'image/jpeg',
        isPrivate: true,
      }),
    ).toBe(95);
  });
});

describe('checkUploadSize', () => {
  const facebook = (mime?: string) =>
    maxUploadSizeFor({ inbox: inbox('Channel::FacebookPage'), mime });

  it('accepts a 60 MB PDF in LINE and refuses a 9 MB image on Facebook, naming the limit', () => {
    const line = (mime?: string) => maxUploadSizeFor({ inbox: inbox('Channel::Line'), mime });
    expect(checkUploadSize({ fileSize: 60 * MB, type: 'application/pdf' }, line)).toBeNull();
    expect(checkUploadSize({ fileSize: 9 * MB, type: 'image/jpeg' }, facebook)).toBe(8);
  });

  it('refuses a file over 95 MB and a file of unknown size', () => {
    expect(checkUploadSize({ fileSize: 96 * MB, type: 'application/pdf' }, facebook)).toBe(95);
    expect(checkUploadSize({ type: 'application/pdf' }, facebook)).toBe(95);
  });
});
