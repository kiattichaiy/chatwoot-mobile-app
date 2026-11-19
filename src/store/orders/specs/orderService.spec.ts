import { AxiosError, AxiosHeaders } from 'axios';
import { apiService } from '@/services/APIService';
import { OrderService, actionsFor, itemsText, trackingText } from '../orderService';

jest.mock('@/services/APIService', () => ({
  apiService: { get: jest.fn(), put: jest.fn() },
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
});

describe('OrderService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lists the conversation orders', async () => {
    (apiService.get as jest.Mock).mockResolvedValue({ data: { payload: [{ id: 1 }] } });

    expect(await OrderService.list(7)).toEqual([{ id: 1 }]);
    expect((apiService.get as jest.Mock).mock.calls[0][0]).toBe('conversations/7/orders');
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
