import { fromUnixTime, formatDistanceToNow, isSameDay, format, differenceInDays } from 'date-fns';
import { th as thLocale } from 'date-fns/locale';
import i18n from '@/i18n';
import { UnixTimestamp } from '@/types';

// SmartBiz: Thai dates and times when the app language is Thai: Thai month
// names, a 24-hour clock and Thai short units. Other languages are unchanged.
export const isThaiLocale = () => (i18n.locale || '').startsWith('th');
export const dateFnsLocale = () => (isThaiLocale() ? thLocale : undefined);

const SHORT_UNITS = {
  en: { now: 'now', m: 'm', h: 'h', d: 'd', mo: 'mo', y: 'y', ago: ' ago' },
  th: {
    now: 'เมื่อสักครู่',
    m: ' นาที',
    h: ' ชม.',
    d: ' วัน',
    mo: ' เดือน',
    y: ' ปี',
    ago: 'ที่แล้ว',
  },
};

export const formatRelativeTime = (time: number) => {
  const unixTime = fromUnixTime(time);
  return formatDistanceToNow(unixTime, { addSuffix: true });
};

// Takes the English phrase of formatRelativeTime and shortens it ("5m", or
// "5 นาที" in Thai).
export const formatTimeToShortForm = (time: string, withAgo = false) => {
  const thai = isThaiLocale();
  const u = thai ? SHORT_UNITS.th : SHORT_UNITS.en;
  const suffix = withAgo ? u.ago : '';
  const timeMappings: { [key: string]: string } = {
    'less than a minute ago': u.now,
    'a minute ago': `1${u.m}${suffix}`,
    'an hour ago': `1${u.h}${suffix}`,
    'a day ago': `1${u.d}${suffix}`,
    'a month ago': `1${u.mo}${suffix}`,
    'a year ago': `1${u.y}${suffix}`,
  };
  // Check if the time string is one of the specific cases
  if (timeMappings[time]) {
    return timeMappings[time];
  }
  const convertToShortTime = time
    .replace(/about|over|almost|/g, '')
    .replace(' minute ago', `${u.m}${suffix}`)
    .replace(' minutes ago', `${u.m}${suffix}`)
    .replace(' hour ago', `${u.h}${suffix}`)
    .replace(' hours ago', `${u.h}${suffix}`)
    .replace(' day ago', `${u.d}${suffix}`)
    .replace(' days ago', `${u.d}${suffix}`)
    .replace(' month ago', `${u.mo}${suffix}`)
    .replace(' months ago', `${u.mo}${suffix}`)
    .replace(' year ago', `${u.y}${suffix}`)
    .replace(' years ago', `${u.y}${suffix}`);
  return thai ? convertToShortTime.trim() : convertToShortTime;
};

export const formatDate = (
  date: UnixTimestamp,
  dateFormat = isThaiLocale() ? 'd MMM yyyy' : 'MMM dd, yyyy',
) => {
  const dateObj = fromUnixTime(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (isSameDay(dateObj, today)) {
    return i18n.t('CONVERSATION.TODAY');
  }
  if (isSameDay(dateObj, yesterday)) {
    return i18n.t('CONVERSATION.YESTERDAY');
  }
  return format(dateObj, dateFormat, { locale: dateFnsLocale() });
};

export const unixTimestampToReadableTime = (unixTimestamp: number) => {
  const date = new Date(unixTimestamp * 1000); // Convert Unix timestamp to milliseconds
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  if (isThaiLocale()) {
    return `${hours.toString().padStart(2, '0')}:${minutes}`;
  }
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedHours = (hours % 12 || 12).toString().padStart(2, '0');

  return `${formattedHours}:${minutes} ${ampm}`;
};

export const getDayDifferenceFromNow = (now: Date, timestampInSeconds: UnixTimestamp) => {
  return differenceInDays(now, fromUnixTime(timestampInSeconds));
};

export const hasOneDayPassed = (timestamp: UnixTimestamp) => {
  if (!timestamp) return true;
  return getDayDifferenceFromNow(new Date(), timestamp) >= 1;
};

export const messageStamp = ({
  time,
  dateFormat = 'h:mm a',
}: {
  time: number;
  dateFormat?: string;
}) => {
  const unixTime = fromUnixTime(time);
  return format(unixTime, dateFormat, { locale: dateFnsLocale() });
};
