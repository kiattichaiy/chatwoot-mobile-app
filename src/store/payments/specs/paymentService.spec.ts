import { AxiosError, AxiosHeaders } from 'axios';
import { apiService } from '@/services/APIService';
import { PaymentService, isValidAmount, normalizeAmount } from '../paymentService';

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

describe('payment amounts', () => {
  it('removes commas and spaces', () => {
    expect(normalizeAmount(' 1,250.50 ')).toBe('1250.50');
    expect(normalizeAmount(undefined)).toBe('');
  });

  it('accepts 0.01 to 9,999,999.99 with at most 2 decimals', () => {
    ['1', '0.01', '1,250.5', '9999999.99'].forEach(amount =>
      expect(isValidAmount(amount)).toBe(true),
    );
    ['', '0', '0.00', '-5', '12.345', '10000000', 'abc'].forEach(amount =>
      expect(isValidAmount(amount)).toBe(false),
    );
  });
});

describe('PaymentService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    PaymentService.clearAvailability();
  });

  it('is available when the list endpoint answers, and asks once per account', async () => {
    (apiService.get as jest.Mock).mockResolvedValue({ data: { payload: [] } });

    expect(await PaymentService.isAvailable(1, 10)).toBe(true);
    expect(await PaymentService.isAvailable(1, 11)).toBe(true);

    expect(apiService.get).toHaveBeenCalledTimes(1);
    expect(apiService.get).toHaveBeenCalledWith('conversations/10/payment_requests', {
      quietStatuses: [403, 404, 422],
    });
  });

  it('is not available while the flag is off (403) and remembers it', async () => {
    (apiService.get as jest.Mock).mockRejectedValue(httpError(403));

    expect(await PaymentService.isAvailable(1, 10)).toBe(false);
    expect(await PaymentService.isAvailable(1, 10)).toBe(false);

    expect(apiService.get).toHaveBeenCalledTimes(1);
  });

  it('asks again after a network error', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    (apiService.get as jest.Mock).mockResolvedValueOnce({ data: { payload: [] } });

    expect(await PaymentService.isAvailable(1, 10)).toBe(false);
    expect(await PaymentService.isAvailable(1, 10)).toBe(true);
  });

  it('checks again after 5 minutes', async () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000);
    (apiService.get as jest.Mock).mockRejectedValueOnce(httpError(403));
    (apiService.get as jest.Mock).mockResolvedValueOnce({ data: { payload: [] } });

    expect(await PaymentService.isAvailable(1, 10)).toBe(false);
    now.mockReturnValue(1_000 + 5 * 60 * 1000);
    expect(await PaymentService.isAvailable(1, 10)).toBe(true);
    now.mockRestore();
  });

  it('posts the normalized amount and trimmed note', async () => {
    (apiService.post as jest.Mock).mockResolvedValue({ data: {} });

    expect(await PaymentService.createRequest(10, '1,250.5', ' เสื้อ ')).toEqual({ ok: true });
    expect(apiService.post).toHaveBeenCalledWith(
      'conversations/10/payment_requests',
      { amount: '1250.5', note: 'เสื้อ' },
      { quietStatuses: [403, 404, 422] },
    );
  });

  it("returns the server's message when the request is refused", async () => {
    (apiService.post as jest.Mock).mockRejectedValue(
      httpError(422, {
        error: 'กรุณาตั้งค่าพร้อมเพย์ในหน้าตั้งค่าก่อน',
        code: 'promptpay_not_configured',
      }),
    );

    expect(await PaymentService.createRequest(10, '100', '')).toEqual({
      ok: false,
      error: 'กรุณาตั้งค่าพร้อมเพย์ในหน้าตั้งค่าก่อน',
    });
  });
});
