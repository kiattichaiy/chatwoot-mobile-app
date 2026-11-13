// SmartBiz Mobile branding (SMARTBIZ.md). The default server is set per build
// with EXPO_PUBLIC_SMARTBIZ_SERVER_URL; without it the user types the URL.

// Custom URL scheme of the app. The SmartBiz server sends SSO / OAuth logins
// back to it: set MOBILE_DEEP_LINK_BASE=smartbizapp on the server.
export const APP_SCHEME = 'smartbizapp';

const parseServer = (value: string | undefined) => {
  const trimmed = (value || '').trim().replace(/\/+$/, '');
  if (!trimmed) return { host: '', url: '', webSocketUrl: '' };

  const withScheme = /^https?:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`;
  const host = withScheme.replace(/^https?:\/\//, '');
  const secure = withScheme.startsWith('https://');
  return {
    host,
    url: `${withScheme}/`,
    webSocketUrl: `${secure ? 'wss' : 'ws'}://${host}/cable`,
  };
};

export const DEFAULT_SERVER = parseServer(process.env.EXPO_PUBLIC_SMARTBIZ_SERVER_URL);

// Test builds only (EXPO_PUBLIC_ALLOW_HTTP=true): a server typed with
// "http://" is used over plain HTTP / WS, e.g. a dev or LAN server without a
// certificate. Store builds leave it off: HTTPS only.
export const ALLOW_HTTP = process.env.EXPO_PUBLIC_ALLOW_HTTP === 'true';

// "Read docs" in Settings; hidden when not set.
export const HELP_CENTER_URL = (process.env.EXPO_PUBLIC_SMARTBIZ_HELP_URL || '').trim();
