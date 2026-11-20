// Product catalog, product cards and order summaries
// (SmartBiz web custom/docs/specs/product-cards.md §4, §7) within the stock (product-stock.md §7).
import axios from 'axios';
import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';

export type StockStatus = 'untracked' | 'in_stock' | 'low' | 'out';

export type CatalogProduct = {
  id: number;
  name: string;
  price: string;
  thumb_url: string | null;
  // Missing on servers older than SmartBiz Web 1.10.0 (= not counted).
  stock?: number | null;
  stock_status?: StockStatus;
};

export type OrderLine = { product: CatalogProduct; quantity: number };

export const MAX_CARDS = 10;
export const MAX_ORDER_ITEMS = 30;
export const MAX_QUANTITY = 999;
const MAX_FEE = 999999.99;
const MONEY_PATTERN = /^\d{1,7}(\.\d{1,2})?$/;

export const normalizeMoney = (value: string | null | undefined): string =>
  String(value ?? '')
    .replace(/,/g, '')
    .trim();

/** Blank is allowed (0); otherwise 0–999,999.99 with at most 2 decimals. */
export const isValidFee = (value: string): boolean => {
  const amount = normalizeMoney(value);
  return amount === '' || (MONEY_PATTERN.test(amount) && Number(amount) <= MAX_FEE);
};

export const toCents = (value: string | null | undefined): number =>
  Math.round(Number(normalizeMoney(value) || 0) * 100);

export const formatMoney = (cents: number): string =>
  (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const orderTotal = (lines: OrderLine[], shipping: string, discount: string): number =>
  lines.reduce((sum, line) => sum + toCents(line.product.price) * line.quantity, 0) +
  toCents(shipping) -
  toCents(discount);

export const clampQuantity = (value: number): number =>
  Math.min(Math.max(Math.floor(value) || 1, 1), MAX_QUANTITY);

const isCounted = (product: CatalogProduct): product is CatalogProduct & { stock: number } =>
  typeof product.stock === 'number';

/** The most an order can ask for: the stock of a counted product (at least 1). */
export const maxQuantity = (product: CatalogProduct): number =>
  isCounted(product) ? Math.max(Math.min(product.stock, MAX_QUANTITY), 1) : MAX_QUANTITY;

/** The lines asking for more than is left. */
export const overStock = (lines: OrderLine[]): OrderLine[] =>
  lines.filter(line => isCounted(line.product) && line.quantity > line.product.stock);

/** i18n key and count of the stock label, or null when the stock is not counted. */
export const stockLabel = (
  product: CatalogProduct,
): { key: 'LEFT' | 'LOW' | 'OUT'; count: number } | null => {
  if (!isCounted(product)) return null;
  if (product.stock_status === 'out' || product.stock <= 0) return { key: 'OUT', count: 0 };
  return { key: product.stock_status === 'low' ? 'LOW' : 'LEFT', count: product.stock };
};

export const STOCK_LABEL_STYLE: Record<'LEFT' | 'LOW' | 'OUT', string> = {
  LEFT: 'text-gray-700',
  LOW: 'text-amber-900 bg-amber-100',
  OUT: 'text-ruby-900 bg-ruby-100',
};

// 403 = the account's product_catalog flag is off; 404 = an older server; 422 = refused input.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [403, 404, 422] };

const AVAILABILITY_TTL_MS = 5 * 60 * 1000;
const availability = new Map<number, { checkedAt: number; result: Promise<boolean> }>();

const serverError = (error: unknown): string | undefined =>
  axios.isAxiosError(error)
    ? (error.response?.data as { error?: string } | undefined)?.error
    : undefined;

const serverCode = (error: unknown): string | undefined =>
  axios.isAxiosError(error)
    ? (error.response?.data as { code?: string } | undefined)?.code
    : undefined;

export class CatalogService {
  /** Whether the account has the product catalog on (checked once per 5 minutes per account). */
  static isAvailable(accountId: number): Promise<boolean> {
    const cached = availability.get(accountId);
    if (cached && Date.now() - cached.checkedAt < AVAILABILITY_TTL_MS) return cached.result;

    const result = apiService
      .get('products', { ...QUIET, params: { page: 1 } })
      .then(() => true)
      .catch(error => {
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

  static async search(query: string): Promise<CatalogProduct[]> {
    const response = await apiService.get<{ payload: CatalogProduct[] }>('products', {
      ...QUIET,
      params: { q: query.trim(), active: 'true' },
    });
    return response.data.payload;
  }

  static async sendCards(
    conversationId: number,
    productIds: number[],
  ): Promise<{ ok: true } | { ok: false; error?: string }> {
    try {
      await apiService.post(
        `conversations/${conversationId}/product_cards`,
        { product_ids: productIds },
        QUIET,
      );
      return { ok: true };
    } catch (error) {
      return { ok: false, error: serverError(error) };
    }
  }

  static async sendOrder(
    conversationId: number,
    order: {
      lines: OrderLine[];
      shipping: string;
      discount: string;
      note: string;
      requestPayment: boolean;
    },
  ): Promise<{ ok: true } | { ok: false; error?: string; code?: string }> {
    try {
      await apiService.post(
        `conversations/${conversationId}/order_summaries`,
        {
          items: order.lines.map(line => ({
            product_id: line.product.id,
            quantity: line.quantity,
          })),
          shipping: normalizeMoney(order.shipping),
          discount: normalizeMoney(order.discount),
          note: order.note.trim(),
          request_payment: order.requestPayment,
        },
        QUIET,
      );
      return { ok: true };
    } catch (error) {
      return { ok: false, error: serverError(error), code: serverCode(error) };
    }
  }
}
