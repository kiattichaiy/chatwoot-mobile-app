import { AxiosError, AxiosHeaders } from 'axios';
import { apiService } from '@/services/APIService';
import {
  OrderService,
  actionsFor,
  hasAddress,
  itemsText,
  recipientError,
  recipientText,
  trackingText,
  hasOtherOrders,
} from '../orderService';

jest.mock('@/services/APIService', () => ({
  apiService: { get: jest.fn(), put: jest.fn(), post: jest.fn() },
}));

const httpError = (status: number, data: unknown = {}) =>
  new AxiosError('failed', String(status), undefined, undefined, {
    status,
    statusText: '',
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe('order helpers', () => {
  it('offers actions until the order is final', () => {
    expect(actionsFor({ status: 'open' })).toEqual(['ship', 'complete', 'cancel']);
    expect(actionsFor({ status: 'shipped' })).toEqual(['edit_tracking', 'complete', 'cancel']);
    expect(actionsFor({ status: 'completed' })).toEqual([]);
    expect(actionsFor({ status: 'cancelled' })).toEqual([]);
  });

  it('writes the items and the tracking line', () => {
    expect(
      itemsText([
        { product_id: 1, name: 'หมวก', quantity: 2 },
        { product_id: 2, name: 'เสื้อ', quantity: 1 },
      ]),
    ).toBe('หมวก × 2, เสื้อ × 1');
    expect(itemsText(undefined)).toBe('');
    expect(trackingText({ carrier: 'Flash Express', tracking_number: 'TH1' })).toBe(
      'Flash Express · TH1',
    );
    expect(trackingText({ carrier: null, tracking_number: null })).toBe('');
  });

  it('writes the recipient line and checks it', () => {
    const recipient = {
      name: 'สมหญิง ใจดี',
      phone: '0812345678',
      address: '99/1 บางพลี สมุทรปราการ',
      postal_code: '10540',
    };
    expect(recipientText(recipient)).toBe(
      'สมหญิง ใจดี · 0812345678 · 99/1 บางพลี สมุทรปราการ 10540',
    );
    expect(recipientText({})).toBe('');
    expect(hasAddress(recipient)).toBe(true);
    expect(hasAddress({ name: 'x' })).toBe(false);
    expect(recipientError(recipient)).toBe('');
    expect(recipientError({ ...recipient, postal_code: '1054' })).toBe('POSTAL_CODE_INVALID');
    expect(recipientError({ ...recipient, name: 'x'.repeat(101) })).toBe('TOO_LONG');
  });
});

describe('OrderService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lists the conversation orders and the remembered recipient', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({ data: { payload: [{ id: 1 }] } });
    expect(await OrderService.list(7)).toEqual({
      orders: [{ id: 1 }],
      savedRecipient: null,
      customer: null,
    });
    expect((apiService.get as jest.Mock).mock.calls[0][0]).toBe('conversations/7/orders');

    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: { payload: [], meta: { saved_recipient: { name: 'A' } } },
    });
    expect((await OrderService.list(7)).savedRecipient).toEqual({ name: 'A' });
  });

  it('reads the customer summary and pages the history (purchase-history.md §4)', async () => {
    const customer = {
      orders_count: 2,
      total: '750.50',
      cancelled_count: 1,
      first_order_at: 1,
      last_order_at: 2,
    };
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: { payload: [], meta: { customer } },
    });
    expect((await OrderService.list(7)).customer).toEqual(customer);

    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: { payload: [{ id: 4, current: false }], meta: { count: 21, page: 2 } },
    });
    expect(await OrderService.history(7, 2)).toEqual({
      orders: [{ id: 4, current: false }],
      count: 21,
    });
    expect((apiService.get as jest.Mock).mock.calls[1]).toEqual([
      'conversations/7/orders',
      expect.objectContaining({ params: { scope: 'contact', page: 2 } }),
    ]);
  });

  it('knows when the contact bought in other chats', () => {
    const customer = {
      orders_count: 2,
      total: '0',
      cancelled_count: 1,
      first_order_at: null,
      last_order_at: null,
    };
    expect(hasOtherOrders(null, 0)).toBe(false);
    expect(hasOtherOrders(customer, 3)).toBe(false);
    expect(hasOtherOrders(customer, 1)).toBe(true);
  });

  it('saves a trimmed recipient and parses pasted text', async () => {
    (apiService.put as jest.Mock).mockResolvedValueOnce({ data: {} });
    expect(await OrderService.updateRecipient(7, 3, { name: ' A ', address: 'B' })).toEqual({
      ok: true,
    });
    expect((apiService.put as jest.Mock).mock.calls[0].slice(0, 2)).toEqual([
      'conversations/7/orders/3',
      { recipient: { name: 'A', phone: '', address: 'B', postal_code: '' } },
    ]);

    (apiService.put as jest.Mock).mockRejectedValueOnce(httpError(422, { error: 'ผิด' }));
    expect(await OrderService.updateRecipient(7, 3, {})).toEqual({ ok: false, error: 'ผิด' });

    (apiService.post as jest.Mock).mockResolvedValueOnce({
      data: { name: 'A', phone: '0812345678' },
    });
    expect(await OrderService.parseRecipient(7, 'A 0812345678')).toEqual({
      name: 'A',
      phone: '0812345678',
    });
    expect((apiService.post as jest.Mock).mock.calls[0].slice(0, 2)).toEqual([
      'conversations/7/orders/parse_recipient',
      { text: 'A 0812345678' },
    ]);
    (apiService.post as jest.Mock).mockRejectedValueOnce(httpError(404));
    expect(await OrderService.parseRecipient(7, 'x')).toBeNull();
  });

  it('updates an order and returns the server error text when refused', async () => {
    (apiService.put as jest.Mock).mockResolvedValueOnce({ data: {} });
    const payload = {
      status: 'shipped' as const,
      carrier: 'DHL',
      tracking_number: 'X1',
      notify: true,
    };

    expect(await OrderService.update(7, 3, payload)).toEqual({ ok: true });
    expect((apiService.put as jest.Mock).mock.calls[0].slice(0, 2)).toEqual([
      'conversations/7/orders/3',
      payload,
    ]);

    (apiService.put as jest.Mock).mockRejectedValueOnce(httpError(422, { error: 'ไม่ได้' }));
    expect(await OrderService.update(7, 3, { status: 'completed' })).toEqual({
      ok: false,
      error: 'ไม่ได้',
    });
  });
});
