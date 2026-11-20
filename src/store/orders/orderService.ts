// Order status and tracking (SmartBiz web custom/docs/specs/order-fulfillment.md §4, §5)
// and recipient (shipping-labels.md §4, §6), and the customer's purchase history
// (purchase-history.md §4, §6).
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
  /** Who the order ships to (web 1.9.0+). */
  recipient?: Recipient;
};

/** The contact's orders over all its chats (web 1.11.0+). */
export type CustomerSummary = {
  orders_count: number;
  total: string;
  cancelled_count: number;
  first_order_at: number | null;
  last_order_at: number | null;
};

export type HistoryOrder = ChatOrder & {
  conversation_id: number;
  inbox_name: string | null;
  current: boolean;
  can_open: boolean;
};

/** Whether the contact has orders outside this chat. */
export const hasOtherOrders = (customer: CustomerSummary | null, chatOrders: number): boolean =>
  Boolean(customer) &&
  (customer as CustomerSummary).orders_count + (customer as CustomerSummary).cancelled_count >
    chatOrders;

export type Recipient = {
  name?: string;
  phone?: string;
  address?: string;
  postal_code?: string;
};

export const RECIPIENT_FIELDS = ['name', 'phone', 'address', 'postal_code'] as const;
export type RecipientField = (typeof RECIPIENT_FIELDS)[number];
export const RECIPIENT_LIMITS: Record<RecipientField, number> = {
  name: 100,
  phone: 20,
  address: 500,
  postal_code: 5,
};
export const PASTE_LIMIT = 1000;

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

export const hasAddress = (recipient: Recipient | null | undefined): boolean =>
  Boolean(recipient?.address);

/** One line: name · phone · address postal code. */
export const recipientText = (recipient: Recipient | null | undefined): string =>
  [
    recipient?.name,
    recipient?.phone,
    [recipient?.address, recipient?.postal_code].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(' · ');

/** The i18n key (under ORDERS.RECIPIENT) of the first problem, or ''. */
export const recipientError = (recipient: Recipient): string => {
  const tooLong = RECIPIENT_FIELDS.some(
    field => (recipient[field] ?? '').trim().length > RECIPIENT_LIMITS[field],
  );
  if (tooLong) return 'TOO_LONG';
  const code = (recipient.postal_code ?? '').trim();
  if (code && !/^\d{5}$/.test(code)) return 'POSTAL_CODE_INVALID';
  return '';
};

const trimRecipient = (recipient: Recipient): Recipient =>
  Object.fromEntries(RECIPIENT_FIELDS.map(field => [field, (recipient[field] ?? '').trim()]));

// 403 = the catalog is off; 404 = an older server or another conversation; 422 = a change that isn't allowed.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [403, 404, 422] };

const serverError = (error: unknown): string | undefined =>
  axios.isAxiosError(error)
    ? (error.response?.data as { error?: string } | undefined)?.error
    : undefined;

export class OrderService {
  /** The orders, the contact's remembered recipient (web 1.9.0+) and purchase summary (1.11.0+). */
  static async list(conversationId: number): Promise<{
    orders: ChatOrder[];
    savedRecipient: Recipient | null;
    customer: CustomerSummary | null;
  }> {
    const response = await apiService.get<{
      payload: ChatOrder[];
      meta?: { saved_recipient?: Recipient | null; customer?: CustomerSummary | null };
    }>(`conversations/${conversationId}/orders`, QUIET);
    return {
      orders: response.data.payload,
      savedRecipient: response.data.meta?.saved_recipient ?? null,
      customer: response.data.meta?.customer ?? null,
    };
  }

  /** One page (20) of the contact's orders over all its chats, newest first. */
  static async history(
    conversationId: number,
    page = 1,
  ): Promise<{ orders: HistoryOrder[]; count: number }> {
    const response = await apiService.get<{ payload: HistoryOrder[]; meta: { count: number } }>(
      `conversations/${conversationId}/orders`,
      { ...QUIET, params: { scope: 'contact', page } },
    );
    return { orders: response.data.payload, count: response.data.meta.count };
  }

  static async updateRecipient(
    conversationId: number,
    orderId: number,
    recipient: Recipient,
  ): Promise<{ ok: true } | { ok: false; error?: string }> {
    try {
      await apiService.put(
        `conversations/${conversationId}/orders/${orderId}`,
        { recipient: trimRecipient(recipient) },
        QUIET,
      );
      return { ok: true };
    } catch (error) {
      return { ok: false, error: serverError(error) };
    }
  }

  /** Splits an address typed in the chat; null when the server can't (e.g. older than 1.9.0). */
  static async parseRecipient(conversationId: number, text: string): Promise<Recipient | null> {
    try {
      const response = await apiService.post<Recipient>(
        `conversations/${conversationId}/orders/parse_recipient`,
        { text },
        QUIET,
      );
      return response.data;
    } catch {
      return null;
    }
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
