// SmartBiz: auto-translate API (custom/docs/specs/mobile-chat-parity.md §3.7, message-auto-translate.md §4).
import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';
import type { AccountTranslateConfig } from '@/utils/autoTranslate';

// Older servers or a missing integration are expected answers here, not alerts.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [403, 404, 422] };

export class AutoTranslateService {
  // The account itself (GET api/v1/accounts/:id): features and settings, readable by members.
  static async fetchAccount(): Promise<AccountTranslateConfig> {
    const response = await apiService.get<AccountTranslateConfig>('', QUIET);
    return response.data;
  }

  static async googleConnected(): Promise<boolean> {
    const response = await apiService.get<{ payload: { id: string; enabled: boolean }[] }>(
      'integrations/apps',
      QUIET,
    );
    return !!response.data.payload.find(app => app.id === 'google_translate')?.enabled;
  }

  // 202; the translations arrive later with message.updated.
  static async request(conversationId: number, messageIds: number[]) {
    await apiService.post(
      `conversations/${conversationId}/messages/auto_translate`,
      { message_ids: messageIds },
      QUIET,
    );
  }
}
