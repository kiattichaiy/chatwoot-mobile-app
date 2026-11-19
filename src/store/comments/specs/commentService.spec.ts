import { AxiosError, AxiosHeaders } from 'axios';
import { apiService } from '@/services/APIService';
import {
  CommentService,
  canReply,
  hasMore,
  serverError,
  type CommentEvent,
} from '../commentService';
import { PushTestService, pushTestMessage } from '@/store/push-test/pushTestService';

jest.mock('@/services/APIService', () => ({
  apiService: { get: jest.fn(), post: jest.fn() },
}));

jest.mock('@/i18n', () => ({
  __esModule: true,
  default: {
    t: (key: string, values?: Record<string, unknown>) =>
      values ? `${key} ${JSON.stringify(values)}` : key,
  },
}));

const httpError = (status: number, data: object = {}) =>
  new AxiosError('failed', String(status), undefined, undefined, {
    status,
    statusText: '',
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

const event = (attrs: Partial<CommentEvent> = {}) =>
  ({ id: 1, private_reply_status: 'none', ...attrs }) as CommentEvent;

describe('comment helpers', () => {
  it('pages by what is loaded against the total count', () => {
    expect(hasMore(50, 120)).toBe(true);
    expect(hasMore(120, 120)).toBe(false);
  });

  it('allows a reply until the private message is sent', () => {
    expect(canReply(event())).toBe(true);
    expect(canReply(event({ private_reply_status: 'failed' }))).toBe(true);
    expect(canReply(event({ private_reply_status: 'sent' }))).toBe(false);
  });

  it('reads the server error message', () => {
    expect(serverError(httpError(422, { error: 'Too old' }))).toBe('Too old');
    expect(serverError(httpError(500))).toBeUndefined();
    expect(serverError(new Error('x'))).toBeUndefined();
  });
});

describe('CommentService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    CommentService.clearAvailability();
  });

  it('shows the page only when the API answers, once per account (AC1)', async () => {
    (apiService.get as jest.Mock).mockResolvedValue({ data: { payload: [], meta: { count: 0 } } });
    expect(await CommentService.isAvailable(1)).toBe(true);
    expect(await CommentService.isAvailable(1)).toBe(true);
    expect(apiService.get).toHaveBeenCalledTimes(1);
    expect((apiService.get as jest.Mock).mock.calls[0][0]).toBe('comment_events');

    (apiService.get as jest.Mock).mockRejectedValueOnce(httpError(403));
    expect(await CommentService.isAvailable(2)).toBe(false);
    (apiService.get as jest.Mock).mockRejectedValueOnce(httpError(500));
    expect(await CommentService.isAvailable(3)).toBe(false);
    expect(await CommentService.isAvailable(3)).toBe(true);
  });

  it('lists a status and page (AC2)', async () => {
    (apiService.get as jest.Mock).mockResolvedValue({
      data: { payload: [event()], meta: { count: 51 } },
    });
    const page = await CommentService.list('all', 2);
    expect(page.meta.count).toBe(51);
    expect((apiService.get as jest.Mock).mock.calls[0][1].params).toEqual({
      status: 'all',
      page: 2,
    });
  });

  it('sends the private reply content (AC3)', async () => {
    (apiService.post as jest.Mock).mockResolvedValue({
      data: { event: event({ private_reply_status: 'sent' }), conversation_display_id: 9 },
    });
    const result = await CommentService.privateReply(1, 'hello');
    expect(result.conversation_display_id).toBe(9);
    expect((apiService.post as jest.Mock).mock.calls[0].slice(0, 2)).toEqual([
      'comment_events/1/private_reply',
      { content: 'hello' },
    ]);
  });
});

describe('PushTestService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows the counts, or that no device is registered', async () => {
    expect(pushTestMessage({ devices: 2, delivered: 1 })).toBe(
      'PUSH_TEST.RESULT {"delivered":1,"devices":2}',
    );
    expect(pushTestMessage({ devices: 0, delivered: 0 })).toBe('PUSH_TEST.NO_DEVICES');

    (apiService.post as jest.Mock).mockResolvedValue({ data: { devices: 1, delivered: 1 } });
    expect(await PushTestService.send()).toContain('PUSH_TEST.RESULT');
    expect((apiService.post as jest.Mock).mock.calls[0][0]).toBe('profile/push_test');
  });

  it('shows the server error, e.g. too soon, else a generic one', async () => {
    (apiService.post as jest.Mock).mockRejectedValueOnce(httpError(429, { error: 'Wait 30 s' }));
    expect(await PushTestService.send()).toBe('Wait 30 s');
    (apiService.post as jest.Mock).mockRejectedValueOnce(httpError(500));
    expect(await PushTestService.send()).toBe('PUSH_TEST.ERROR');
  });
});
