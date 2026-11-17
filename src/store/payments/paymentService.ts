// PromptPay payment requests (SmartBiz web custom/docs/specs/promptpay-payments.md §4, §7).
import axios from 'axios';
import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';

export const AMOUNT_PATTERN = /^\d{1,7}(\.\d{1,2})?$/;

export const normalizeAmount = (value: string | null | undefined): string =>
  String(value ?? '')
    .replace(/,/g, '')
    .trim();

export const isValidAmount = (value: string | null | undefined): boolean => {
  const amount = normalizeAmount(value);
  return AMOUNT_PATTERN.test(amount) && Number(amount) >= 0.01;
};

// 403 = the account's promptpay_payments flag is off; 422 = bad amount or PromptPay not set up.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [403, 404, 422] };

// Whether the feature is on, per account, re-checked after a few minutes so a flag turned on
// in Super Admin shows up without restarting the app. The list endpoint answers 403 while off.
const AVAILABILITY_TTL_MS = 5 * 60 * 1000;
const availability = new Map<number, { checkedAt: number; result: Promise<boolean> }>();

export class PaymentService {
  static isAvailable(accountId: number, conversationId: number): Promise<boolean> {
    const cached = availability.get(accountId);
    if (cached && Date.now() - cached.checkedAt < AVAILABILITY_TTL_MS) return cached.result;

    const result = apiService
      .get(`conversations/${conversationId}/payment_requests`, QUIET)
      .then(() => true)
      .catch(error => {
        // Only a definite answer is remembered; a network error is asked again next time.
        const definite =
          axios.isAxiosError(error) && [403, 404].includes(error.response?.status ?? 0);
        if (!definite) availability.delete(accountId);
        return false;
      });
    availability.set(accountId, { checkedAt: Date.now(), result });
    return result;
  }

  static clearAvailability() {
    availability.clear();
  }

  /** Sends the QR message; resolves with the server's error text on a 422/403. */
  static async createRequest(
    conversationId: number,
    amount: string,
    note: string,
  ): Promise<{ ok: true } | { ok: false; error?: string }> {
    try {
      await apiService.post(
        `conversations/${conversationId}/payment_requests`,
        { amount: normalizeAmount(amount), note: note.trim() },
        QUIET,
      );
      return { ok: true };
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error
        : undefined;
      return { ok: false, error: message };
    }
  }
}
