import { AxiosError, AxiosHeaders } from 'axios';
import { apiService } from '@/services/APIService';
import { SalesService, formatBaht, periodParams } from '../salesService';

jest.mock('@/services/APIService', () => ({
  apiService: { get: jest.fn() },
}));

const httpError = (status: number) =>
  new AxiosError('failed', String(status), undefined, undefined, {
    status,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe('sales helpers', () => {
  it('builds the period ending today in the phone time zone', () => {
    const now = new Date(2026, 10, 19, 12, 0);
    expect(periodParams(1, now)).toMatchObject({ since: '2026-11-19', until: '2026-11-19' });
    expect(periodParams(7, now)).toEqual({
      since: '2026-11-13',
      until: '2026-11-19',
      timezone_offset: -now.getTimezoneOffset() / 60,
    });
    expect(periodParams(30, now).since).toBe('2026-10-21');
  });

  it('formats baht with two decimals', () => {
    expect(formatBaht('1234.5')).toBe('1,234.50');
    expect(formatBaht(null)).toBe('0.00');
  });
});

describe('SalesService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    SalesService.clearAvailability();
  });

  it('is available when the report answers, and asks once per account', async () => {
    (apiService.get as jest.Mock).mockResolvedValue({ data: {} });

    expect(await SalesService.isAvailable(1)).toBe(true);
    expect(await SalesService.isAvailable(1)).toBe(true);
    expect(apiService.get).toHaveBeenCalledTimes(1);
    expect((apiService.get as jest.Mock).mock.calls[0][0]).toBe('sales_report');
  });

  it('is hidden for 401 / 403 / 404 and retries after other errors', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce(httpError(403));
    expect(await SalesService.isAvailable(1)).toBe(false);
    expect(await SalesService.isAvailable(1)).toBe(false);
    expect(apiService.get).toHaveBeenCalledTimes(1);

    (apiService.get as jest.Mock).mockRejectedValueOnce(httpError(500));
    expect(await SalesService.isAvailable(2)).toBe(false);
    (apiService.get as jest.Mock).mockResolvedValueOnce({ data: {} });
    expect(await SalesService.isAvailable(2)).toBe(true);
  });

  it('loads the report for a period', async () => {
    (apiService.get as jest.Mock).mockResolvedValue({ data: { summary: { orders_count: 2 } } });

    const report = await SalesService.getReport(30);

    expect(report.summary.orders_count).toBe(2);
    const [, config] = (apiService.get as jest.Mock).mock.calls[0];
    expect(config.params).toMatchObject({ until: periodParams(1).until });
  });
});
