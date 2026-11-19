// Push notification self-test (SmartBiz web custom/docs/specs/push-test.md §3, §4).
import i18n from '@/i18n';
import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';
import { serverError } from '@/store/comments/commentService';

export type PushTestResult = { devices: number; delivered: number };

/** The toast text for a test result. */
export const pushTestMessage = ({ devices, delivered }: PushTestResult): string =>
  devices ? i18n.t('PUSH_TEST.RESULT', { delivered, devices }) : i18n.t('PUSH_TEST.NO_DEVICES');

// 404 = an older server; 429 = tested less than 30 seconds ago.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [404, 429] };

export class PushTestService {
  /** Sends the test and answers the message to show. */
  static async send(): Promise<string> {
    try {
      const response = await apiService.post<PushTestResult>('profile/push_test', undefined, QUIET);
      return pushTestMessage(response.data);
    } catch (error) {
      return serverError(error) ?? i18n.t('PUSH_TEST.ERROR');
    }
  }
}
