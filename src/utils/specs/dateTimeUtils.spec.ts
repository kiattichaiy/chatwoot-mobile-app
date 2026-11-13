import i18n from '@/i18n';
import {
  formatDate,
  formatTimeToShortForm,
  formatRelativeTime,
  unixTimestampToReadableTime,
} from '@/utils/dateTimeUtils';

describe('#dynamicTime', () => {
  it('returns correct value', () => {
    Date.now = jest.fn(() => new Date(Date.UTC(2023, 1, 14)).valueOf());
    expect(formatRelativeTime(1612971343)).toEqual('about 2 years ago');
  });
});

describe('formatTimeToShortForm', () => {
  it('should handle special cases', () => {
    expect(formatTimeToShortForm('less than a minute ago')).toBe('now');
    expect(formatTimeToShortForm('a minute ago')).toBe('1m');
    expect(formatTimeToShortForm('an hour ago')).toBe('1h');
    expect(formatTimeToShortForm('a day ago')).toBe('1d');
    expect(formatTimeToShortForm('a month ago')).toBe('1mo');
    expect(formatTimeToShortForm('a year ago')).toBe('1y');
  });

  it('should handle special cases with "ago" suffix', () => {
    expect(formatTimeToShortForm('less than a minute ago', true)).toBe('now');
    expect(formatTimeToShortForm('a minute ago', true)).toBe('1m ago');
    expect(formatTimeToShortForm('an hour ago', true)).toBe('1h ago');
    expect(formatTimeToShortForm('a day ago', true)).toBe('1d ago');
    expect(formatTimeToShortForm('a month ago', true)).toBe('1mo ago');
    expect(formatTimeToShortForm('a year ago', true)).toBe('1y ago');
  });

  it('should handle regular time formats', () => {
    expect(formatTimeToShortForm('2 minutes ago')).toBe('2m');
    expect(formatTimeToShortForm('5 hours ago')).toBe('5h');
    expect(formatTimeToShortForm('3 days ago')).toBe('3d');
    expect(formatTimeToShortForm('6 months ago')).toBe('6mo');
    expect(formatTimeToShortForm('2 years ago')).toBe('2y');
  });

  it('should handle regular time formats with "ago" suffix', () => {
    expect(formatTimeToShortForm('2 minutes ago', true)).toBe('2m ago');
    expect(formatTimeToShortForm('5 hours ago', true)).toBe('5h ago');
    expect(formatTimeToShortForm('3 days ago', true)).toBe('3d ago');
    expect(formatTimeToShortForm('6 months ago', true)).toBe('6mo ago');
    expect(formatTimeToShortForm('2 years ago', true)).toBe('2y ago');
  });

  it('should handle time strings with "about/over/almost"', () => {
    expect(formatTimeToShortForm('about 2 minutes ago')).toBe(' 2m');
    expect(formatTimeToShortForm('over 5 hours ago')).toBe(' 5h');
    expect(formatTimeToShortForm('almost 3 days ago')).toBe(' 3d');
  });
});

describe('Thai (SmartBiz)', () => {
  const previous = i18n.locale;
  beforeEach(() => {
    i18n.locale = 'th';
  });
  afterEach(() => {
    i18n.locale = previous;
  });

  it('shortens relative times with Thai units', () => {
    expect(formatTimeToShortForm('less than a minute ago')).toBe('เมื่อสักครู่');
    expect(formatTimeToShortForm('33 minutes ago')).toBe('33 นาที');
    expect(formatTimeToShortForm('about 2 hours ago')).toBe('2 ชม.');
    expect(formatTimeToShortForm('a day ago', true)).toBe('1 วันที่แล้ว');
    expect(formatTimeToShortForm('6 months ago', true)).toBe('6 เดือนที่แล้ว');
  });

  it('uses a 24-hour clock for message times', () => {
    const fivePm = new Date(2026, 10, 13, 17, 1).getTime() / 1000;
    expect(unixTimestampToReadableTime(fivePm)).toBe('17:01');
  });

  it('formats older dates with Thai month names', () => {
    const date = new Date(2026, 0, 5, 12).getTime() / 1000;
    expect(formatDate(date)).toBe('5 ม.ค. 2026');
  });
});
