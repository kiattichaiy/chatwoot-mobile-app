import { scopedUrl } from '../accountUrl';

describe('scopedUrl', () => {
  it('puts account routes under the account', () => {
    expect(scopedUrl('conversations/7/pin', 1)).toBe('api/v1/accounts/1/conversations/7/pin');
  });

  it('keeps profile routes outside the account', () => {
    expect(scopedUrl('profile', 1)).toBe('api/v1/profile');
    expect(scopedUrl('profile/availability', undefined)).toBe('api/v1/profile/availability');
  });

  // SmartBiz: the account itself (features and settings, mobile-chat-parity.md §3.7).
  it('reads the account itself for an empty route', () => {
    expect(scopedUrl('', 1)).toBe('api/v1/accounts/1');
  });

  it('leaves other urls alone without an account', () => {
    expect(scopedUrl('conversations', undefined)).toBe('conversations');
    expect(scopedUrl(undefined, undefined)).toBeUndefined();
  });
});
