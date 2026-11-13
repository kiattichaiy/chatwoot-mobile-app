import { apiService } from '@/services/APIService';
import { NewConversationService, toContactOption } from '../newConversationService';

jest.mock('@/services/APIService', () => ({
  apiService: { get: jest.fn(), post: jest.fn() },
}));

const get = apiService.get as jest.Mock;
const post = apiService.post as jest.Mock;

describe('NewConversationService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lists recent contacts when the query is empty', async () => {
    get.mockResolvedValue({ data: { payload: [{ id: 1, name: 'สมชาย', email: null }] } });
    const result = await NewConversationService.findContacts('  ');
    expect(get).toHaveBeenCalledWith('contacts', {
      params: { page: 1, sort: '-last_activity_at' },
    });
    expect(result).toEqual([
      { id: 1, name: 'สมชาย', email: null, phoneNumber: null, thumbnail: null },
    ]);
  });

  it('searches contacts with the trimmed query', async () => {
    get.mockResolvedValue({ data: { payload: [] } });
    await NewConversationService.findContacts(' mal ');
    expect(get).toHaveBeenCalledWith('contacts/search', {
      params: { q: 'mal', page: 1, sort: '-last_activity_at' },
    });
  });

  it('maps contactable inboxes', async () => {
    get.mockResolvedValue({
      data: {
        payload: [
          { source_id: 'abc', inbox: { id: 7, name: 'LINE', channel_type: 'Channel::Api' } },
        ],
      },
    });
    const result = await NewConversationService.contactableInboxes(3);
    expect(get).toHaveBeenCalledWith('contacts/3/contactable_inboxes');
    expect(result).toEqual([{ id: 7, name: 'LINE', channelType: 'Channel::Api', sourceId: 'abc' }]);
  });

  it('creates the conversation with the first message', async () => {
    post.mockResolvedValue({ data: { id: 42 } });
    const id = await NewConversationService.create({
      contactId: 3,
      inboxId: 7,
      message: ' สวัสดี ',
    });
    expect(post).toHaveBeenCalledWith('conversations', {
      contact_id: 3,
      inbox_id: 7,
      message: { content: 'สวัสดี' },
    });
    expect(id).toBe(42);
  });

  it('passes the contact source id of the chosen channel', async () => {
    post.mockResolvedValue({ data: { id: 43 } });
    await NewConversationService.create({
      contactId: 3,
      inboxId: 7,
      sourceId: 'abc',
      message: 'hi',
    });
    expect(post).toHaveBeenCalledWith('conversations', {
      contact_id: 3,
      inbox_id: 7,
      source_id: 'abc',
      message: { content: 'hi' },
    });
  });

  it('falls back to email, phone or id for nameless contacts', () => {
    expect(toContactOption({ id: 5, name: '', email: 'a@b.co' }).name).toBe('a@b.co');
    expect(toContactOption({ id: 5, phone_number: '+66' }).name).toBe('+66');
    expect(toContactOption({ id: 5 }).name).toBe('#5');
  });
});
