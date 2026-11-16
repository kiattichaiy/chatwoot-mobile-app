import reducer from '../settingsSlice';
import { settingsActions } from '../settingsActions';

jest.mock('@sentry/react-native', () => ({ captureException: jest.fn() }));
jest.mock('react-native-permissions', () => jest.requireActual('react-native-permissions/mock'));
jest.mock('@react-native-firebase/messaging', () => jest.fn());
jest.mock('react-native-device-info', () => ({
  getSystemName: jest.fn(),
  getManufacturer: jest.fn(),
  getModel: jest.fn(),
  getApiLevel: jest.fn(),
  getBrand: jest.fn(),
  getBuildNumber: jest.fn(),
  getUniqueId: jest.fn(),
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/utils/toastUtils', () => ({ showToast: jest.fn() }));
jest.mock('@/utils/navigationUtils', () => ({ navigate: jest.fn() }));

const versionFetched = (payload: { version: string; smartbiz_version?: string; build?: string }) =>
  settingsActions.getChatwootVersion.fulfilled(payload, 'request-id', {
    installationUrl: 'https://smartbiz.example/',
  });

describe('settingsSlice server version', () => {
  it('stores the SmartBiz server version and build next to the Chatwoot version', () => {
    const state = reducer(
      undefined,
      versionFetched({ version: '4.19.1', smartbiz_version: '1.0.0', build: 'abc1234' }),
    );

    expect(state.version).toBe('4.19.1');
    expect(state.serverVersion).toBe('1.0.0');
    expect(state.serverBuild).toBe('abc1234');
  });

  it('clears the SmartBiz version for servers that do not send one', () => {
    const withVersion = reducer(
      undefined,
      versionFetched({ version: '4.19.1', smartbiz_version: '1.0.0', build: 'abc1234' }),
    );
    const state = reducer(withVersion, versionFetched({ version: '4.12.0' }));

    expect(state.version).toBe('4.12.0');
    expect(state.serverVersion).toBe('');
    expect(state.serverBuild).toBe('');
  });
});
