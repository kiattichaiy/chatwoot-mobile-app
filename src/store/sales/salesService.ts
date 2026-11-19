// Sales report (SmartBiz web custom/docs/specs/sales-report.md §4, §7).
import axios from 'axios';
import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';
import type { OrderStatus } from '@/store/orders/orderService';

export type SalesSummary = {
  orders_count: number;
  orders_total: string;
  average_order: string;
  /** Orders in the period still waiting to ship (web 1.7.0+). */
  to_ship_count?: number;
  paid_count: number;
  paid_total: string;
  outstanding_count: number;
  outstanding_total: string;
};

export type SalesAgent = {
  id: number | null;
  name: string;
  orders_count: number;
  orders_total: string;
  paid_total: string;
};

export type SalesProduct = { product_id: number; name: string; quantity: number; revenue: string };

export type PaymentStatus = 'none' | 'pending' | 'review' | 'paid' | 'cancelled';

export type SalesOrder = {
  id: number;
  code: string;
  created_at: number;
  total: string;
  payment_status: PaymentStatus;
  /** Delivery status (web 1.7.0+). */
  status?: OrderStatus;
  conversation_id: number;
  contact_name: string | null;
  agent_name: string | null;
  inbox_name: string;
};

export type SalesReport = {
  summary: SalesSummary;
  agents: SalesAgent[];
  products: SalesProduct[];
  recent_orders: SalesOrder[];
};

// Days in the period; 1 = today.
export const PERIODS = [1, 7, 30] as const;
export type Period = (typeof PERIODS)[number];

const pad = (value: number) => String(value).padStart(2, '0');
const isoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** since / until (inclusive) for the last `days` days ending today, in the phone's time zone. */
export const periodParams = (days: number, now: Date = new Date()) => {
  const since = new Date(now);
  since.setDate(since.getDate() - (days - 1));
  return {
    since: isoDate(since),
    until: isoDate(now),
    timezone_offset: -now.getTimezoneOffset() / 60,
  };
};

export const formatBaht = (amount: string | number | null | undefined): string =>
  Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// 401 = not allowed to see reports; 403 = neither catalog nor PromptPay is on; 404 = an older server.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [401, 403, 404, 422] };

const AVAILABILITY_TTL_MS = 5 * 60 * 1000;
const availability = new Map<number, { checkedAt: number; result: Promise<boolean> }>();

export class SalesService {
  /** Whether this user can see the account's sales report (checked once per 5 minutes per account). */
  static isAvailable(accountId: number): Promise<boolean> {
    const cached = availability.get(accountId);
    if (cached && Date.now() - cached.checkedAt < AVAILABILITY_TTL_MS) return cached.result;

    const result = apiService
      .get('sales_report', { ...QUIET, params: periodParams(1) })
      .then(() => true)
      .catch(error => {
        const definite =
          axios.isAxiosError(error) && [401, 403, 404].includes(error.response?.status ?? 0);
        if (!definite) availability.delete(accountId);
        return false;
      });
    availability.set(accountId, { checkedAt: Date.now(), result });
    return result;
  }

  static clearAvailability() {
    availability.clear();
  }

  static async getReport(days: Period): Promise<SalesReport> {
    const response = await apiService.get<SalesReport>('sales_report', {
      ...QUIET,
      params: periodParams(days),
    });
    return response.data;
  }
}
