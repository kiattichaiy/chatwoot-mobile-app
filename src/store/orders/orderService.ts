// Order status and tracking (SmartBiz web custom/docs/specs/order-fulfillment.md §4, §5).
import axios from 'axios';
import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';

export type OrderStatus = 'open' | 'shipped' | 'completed' | 'cancelled';
export type OrderAction = 'ship' | 'edit_tracking' | 'complete' | 'cancel';

export type ChatOrder = {
  id: number;
  code: string;
  status: OrderStatus;
  payment_status: 'none' | 'pending' | 'review' | 'paid' | 'cancelled';
  total: string;
  items: { product_id: number; name: string; quantity: number }[];
  carrier: string | null;
  tracking_number: string | null;
  created_at: number;
  shipped_at: number | null;
  agent_name: string | null;
};

export type OrderUpdate = {
  status: 'shipped' | 'completed' | 'cancelled';
  carrier?: string;
  tracking_number?: string;
  notify?: boolean;
};

// Suggestions only; the carrier is free text.
export const CARRIERS = [
  'ไปรษณีย์ไทย',
  'Kerry Express',
  'Flash Express',
  'J&T Express',
  'SPX Express',
  'Ninja Van',
  'BEST Express',
  'DHL',
  'Lalamove',
];

/** Tailwind classes of the status pill. */
export const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  open: 'bg-amber-100 text-amber-900',
  shipped: 'bg-blue-100 text-blue-900',
  completed: 'bg-teal-100 text-teal-900',
  cancelled: 'bg-gray-100 text-gray-800',
};

export const CARRIER_LENGTH = 50;
export const TRACKING_LENGTH = 64;

export const actionsFor = (order: Pick<ChatOrder, 'status'>): OrderAction[] => {
  if (order.status === 'open') return ['ship', 'complete', 'cancel'];
  if (order.status === 'shipped') return ['edit_tracking', 'complete', 'cancel'];
  return [];
};

export const itemsText = (items: ChatOrder['items'] | null | undefined): string =>
  (items ?? []).map(item => `${item.name} × ${item.quantity}`).join(', ');

export const trackingText = (order: Pick<ChatOrder, 'carrier' | 'tracking_number'>): string =>
  [order.carrier, order.tracking_number].filter(Boolean).join(' · ');

// 403 = the catalog is off; 404 = an older server or another conversation; 422 = a change that isn't allowed.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [403, 404, 422] };

const serverError = (error: unknown): string | undefined =>
  axios.isAxiosError(error)
    ? (error.response?.data as { error?: string } | undefined)?.error
    : undefined;

export class OrderService {
  static async list(conversationId: number): Promise<ChatOrder[]> {
    const response = await apiService.get<{ payload: ChatOrder[] }>(
      `conversations/${conversationId}/orders`,
      QUIET,
    );
    return response.data.payload;
  }

  /** Resolves with the server's error text on a 422/403. */
  static async update(
    conversationId: number,
    orderId: number,
    payload: OrderUpdate,
  ): Promise<{ ok: true } | { ok: false; error?: string }> {
    try {
      await apiService.put(`conversations/${conversationId}/orders/${orderId}`, payload, QUIET);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: serverError(error) };
    }
  }
}
