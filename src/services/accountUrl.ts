// Where an API route lives: under the active account, or outside it for the profile routes.
export const NON_ACCOUNT_ROUTES = [
  'profile',
  'profile/availability',
  'notification_subscriptions',
  'profile/set_active_account',
  'profile/work_preferences',
  'profile/push_test',
];

// SmartBiz: '' names the account itself (GET api/v1/accounts/:id, mobile-chat-parity.md §3.7).
export const scopedUrl = (url: string | undefined, accountId: number | undefined) => {
  if (url !== undefined && NON_ACCOUNT_ROUTES.includes(url)) return `api/v1/${url}`;
  if (!accountId || url === undefined) return url;
  return url === '' ? `api/v1/accounts/${accountId}` : `api/v1/accounts/${accountId}/${url}`;
};
