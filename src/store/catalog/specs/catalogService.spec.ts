import { AxiosError, AxiosHeaders } from 'axios';
import { apiService } from '@/services/APIService';
import {
  CatalogService,
  clampQuantity,
  formatMoney,
  isValidFee,
  maxQuantity,
  orderTotal,
  overStock,
  stockLabel,
  toCents,
  type OrderLine,
} from '../catalogService';

jest.mock('@/services/APIService', () => ({
  apiService: { get: jest.fn(), post: jest.fn() },
}));

const httpError = (status: number, data: unknown = {}) =>
  new AxiosError('failed', String(status), undefined, undefined, {
    status,
    statusText: '',
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

const QUIET = { quietStatuses: [403, 404, 422] };
const shirt = { id: 1, name: 'เสื้อยืด', price: '250.00', thumb_url: null };
const cap = { id: 2, name: 'หมวก', price: '150.00', thumb_url: null };

describe('catalog money helpers', () => {
  it('accepts blank or 0–999,999.99 fees with at most 2 decimals', () => {
    ['', '0', '50', '1,250.5', '999999.99'].forEach(fee => expect(isValidFee(fee)).toBe(true));
    ['-1', '12.345', '1000000', 'abc'].forEach(fee => expect(isValidFee(fee)).toBe(false));
  });

  it('adds lines and shipping, then takes off the discount, in satang', () => {
    const lines: OrderLine[] = [
      { product: shirt, quantity: 2 },
      { product: cap, quantity: 1 },
    ];
    expect(orderTotal(lines, '50', '20')).toBe(68000);
    expect(formatMoney(68000)).toBe('680.00');
    expect(toCents('0.1')).toBe(10);
  });

  it('keeps quantities between 1 and 999', () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(5)).toBe(5);
    expect(clampQuantity(2000)).toBe(999);
  });
});

describe('catalog stock helpers (product-stock.md §7)', () => {
  const counted = (stock: number | null, status?: 'in_stock' | 'low' | 'out') => ({
    ...shirt,
    stock,
    stock_status: status,
  });

  it('labels counted products and skips the others', () => {
    expect(stockLabel(shirt)).toBeNull();
    expect(stockLabel(counted(null, undefined))).toBeNull();
    expect(stockLabel(counted(8, 'in_stock'))).toEqual({ key: 'LEFT', count: 8 });
    expect(stockLabel(counted(2, 'low'))).toEqual({ key: 'LOW', count: 2 });
    expect(stockLabel(counted(0, 'out'))).toEqual({ key: 'OUT', count: 0 });
  });

  it('limits quantities to the stock and finds lines over it', () => {
    expect(maxQuantity(shirt)).toBe(999);
    expect(maxQuantity(counted(4))).toBe(4);
    expect(maxQuantity(counted(0))).toBe(1);
    const lines: OrderLine[] = [
      { product: counted(2), quantity: 2 },
      { product: { ...cap, stock: 0 }, quantity: 1 },
      { product: shirt, quantity: 50 },
    ];
    expect(overStock(lines).map(line => line.product.id)).toEqual([2]);
  });
});

describe('CatalogService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    CatalogService.clearAvailability();
  });

  it('is available when the product list answers, and asks once per account', async () => {
    (apiService.get as jest.Mock).mockResolvedValue({ data: { payload: [] } });

    expect(await CatalogService.isAvailable(1)).toBe(true);
    expect(await CatalogService.isAvailable(1)).toBe(true);

    expect(apiService.get).toHaveBeenCalledTimes(1);
    expect(apiService.get).toHaveBeenCalledWith('products', { ...QUIET, params: { page: 1 } });
  });

  it('is not available while the flag is off (403)', async () => {
    (apiService.get as jest.Mock).mockRejectedValue(httpError(403));

    expect(await CatalogService.isAvailable(1)).toBe(false);
    expect(await CatalogService.isAvailable(1)).toBe(false);
    expect(apiService.get).toHaveBeenCalledTimes(1);
  });

  it('asks again after a network error', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    (apiService.get as jest.Mock).mockResolvedValueOnce({ data: { payload: [] } });

    expect(await CatalogService.isAvailable(1)).toBe(false);
    expect(await CatalogService.isAvailable(1)).toBe(true);
  });

  it('searches active products only', async () => {
    (apiService.get as jest.Mock).mockResolvedValue({ data: { payload: [shirt] } });

    expect(await CatalogService.search(' เสื้อ ')).toEqual([shirt]);
    expect(apiService.get).toHaveBeenCalledWith('products', {
      ...QUIET,
      params: { q: 'เสื้อ', active: 'true' },
    });
  });

  it('sends product cards in the order picked', async () => {
    (apiService.post as jest.Mock).mockResolvedValue({ data: {} });

    expect(await CatalogService.sendCards(42, [2, 1])).toEqual({ ok: true });
    expect(apiService.post).toHaveBeenCalledWith(
      'conversations/42/product_cards',
      { product_ids: [2, 1] },
      QUIET,
    );
  });

  it('sends an order summary with normalized fees', async () => {
    (apiService.post as jest.Mock).mockResolvedValue({ data: {} });

    const result = await CatalogService.sendOrder(42, {
      lines: [{ product: shirt, quantity: 2 }],
      shipping: '1,050',
      discount: '',
      note: ' ส่งด่วน ',
      requestPayment: true,
    });

    expect(result).toEqual({ ok: true });
    expect(apiService.post).toHaveBeenCalledWith(
      'conversations/42/order_summaries',
      {
        items: [{ product_id: 1, quantity: 2 }],
        shipping: '1050',
        discount: '',
        note: 'ส่งด่วน',
        request_payment: true,
      },
      QUIET,
    );
  });

  it("returns the server's message when the order is refused", async () => {
    (apiService.post as jest.Mock).mockRejectedValue(
      httpError(422, { error: 'กรุณาตั้งค่าพร้อมเพย์ก่อน', code: 'promptpay_not_configured' }),
    );

    expect(await CatalogService.sendCards(42, [1])).toEqual({
      ok: false,
      error: 'กรุณาตั้งค่าพร้อมเพย์ก่อน',
    });
  });

  it('returns the code when the order is out of stock', async () => {
    (apiService.post as jest.Mock).mockRejectedValue(
      httpError(422, { error: 'สินค้าไม่พอ: เสื้อยืด (เหลือ 1)', code: 'out_of_stock' }),
    );

    expect(
      await CatalogService.sendOrder(42, {
        lines: [{ product: shirt, quantity: 2 }],
        shipping: '',
        discount: '',
        note: '',
        requestPayment: false,
      }),
    ).toEqual({ ok: false, error: 'สินค้าไม่พอ: เสื้อยืด (เหลือ 1)', code: 'out_of_stock' });
  });
});
