// Facebook / Instagram comments and private replies
// (SmartBiz web custom/docs/specs/comment-private-replies.md §4, mobile-comments.md §3).
import axios from 'axios';
import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';

export type ReplyStatus = 'none' | 'sent' | 'skipped' | 'failed';
export type CommentFilter = 'unanswered' | 'all';

export type CommentEvent = {
  id: number;
  inbox_id: number;
  platform: 'facebook' | 'instagram' | string;
  comment_id: string;
  post_id: string | null;
  post_url: string | null;
  live: boolean;
  author_name: string | null;
  text: string | null;
  rule: { id: number; name: string } | null;
  private_reply_status: ReplyStatus;
  public_reply_status: string | null;
  skip_reason: string | null;
  error: string | null;
  conversation_display_id: number | null;
  commented_at: number | null;
  created_at: number;
};

export type CommentPage = { payload: CommentEvent[]; meta: { count: number } };

export const PER_PAGE = 50;
export const MAX_REPLY = 1000;
export const SKIP_REASONS = ['own_comment', 'too_old', 'already_replied_on_post', 'no_rule'];

export const REPLY_STATUS_STYLE: Record<ReplyStatus, string> = {
  none: 'bg-gray-100 text-gray-800',
  sent: 'bg-teal-100 text-teal-900',
  skipped: 'bg-amber-100 text-amber-900',
  failed: 'bg-ruby-100 text-ruby-900',
};

/** Whether another page exists after `loaded` comments. */
export const hasMore = (loaded: number, count: number) => loaded < count;

/** Comments not sent yet can be answered (the server re-checks the 7-day limit). */
export const canReply = (event: CommentEvent) => event.private_reply_status !== 'sent';

/** The server's message, if it sent one. */
export const serverError = (error: unknown): string | undefined => {
  if (!axios.isAxiosError(error)) return undefined;
  const message = (error.response?.data as { error?: unknown } | undefined)?.error;
  return typeof message === 'string' && message ? message : undefined;
};

// 401 = signed out elsewhere; 403 = comment replies off or no permission; 404 = an older server.
const QUIET: AccountScopedRequestConfig = { quietStatuses: [401, 403, 404, 422] };

const AVAILABILITY_TTL_MS = 5 * 60 * 1000;
const availability = new Map<number, { checkedAt: number; result: Promise<boolean> }>();

export class CommentService {
  /** Whether the comments page answers for this user (checked once per 5 minutes per account). */
  static isAvailable(accountId: number): Promise<boolean> {
    const cached = availability.get(accountId);
    if (cached && Date.now() - cached.checkedAt < AVAILABILITY_TTL_MS) return cached.result;

    const result = apiService
      .get('comment_events', { ...QUIET, params: { status: 'unanswered', page: 1 } })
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

  static async list(status: CommentFilter, page: number): Promise<CommentPage> {
    const response = await apiService.get<CommentPage>('comment_events', {
      ...QUIET,
      params: { status, page },
    });
    return response.data;
  }

  static async privateReply(
    id: number,
    content: string,
  ): Promise<{ event: CommentEvent; conversation_display_id: number }> {
    const response = await apiService.post<{
      event: CommentEvent;
      conversation_display_id: number;
    }>(`comment_events/${id}/private_reply`, { content }, QUIET);
    return response.data;
  }
}
