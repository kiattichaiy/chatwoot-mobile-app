import { MAXIMUM_FILE_UPLOAD_SIZE } from '@/constants';
import en from '../en.json';
import th from '../th.json';

describe('SmartBiz strings', () => {
  it.each([
    ['en', en],
    ['th', th],
  ])('%s has the action sheet title and every priority name', (_locale, strings) => {
    expect(strings.CONVERSATION.SELECT_ACTION).toBeTruthy();
    ['NONE', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'].forEach(key => {
      expect(strings.CONVERSATION.PRIORITY.OPTIONS[key as 'HIGH']).toBeTruthy();
    });
  });

  it('shows the real attachment size limit instead of a fixed number', () => {
    expect(en.CONVERSATION.FILE_SIZE_LIMIT).toContain('%{size}');
    expect(th.CONVERSATION.FILE_SIZE_LIMIT).toContain('%{size}');
    // SmartBiz: the installation limit (mobile-chat-parity.md §3.6).
    expect(MAXIMUM_FILE_UPLOAD_SIZE).toBe(95);
  });
});
