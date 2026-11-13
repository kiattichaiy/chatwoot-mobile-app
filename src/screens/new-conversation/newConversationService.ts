import { apiService } from '@/services/APIService';

// Starting a conversation from the app, the same calls the web "New conversation"
// dialog makes (SmartBiz server, Chatwoot 4.19 API):
//   GET  contacts?sort=-last_activity_at          recent contacts
//   GET  contacts/search?q=…                      contact search
//   GET  contacts/:id/contactable_inboxes         channels this contact can be messaged on
//   POST conversations {contact_id, inbox_id, message: {content}}
// The server builds the contact inbox itself when it gets contact_id + inbox_id.

export type ContactOption = {
  id: number;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  thumbnail: string | null;
};

export type InboxOption = {
  id: number;
  name: string;
  channelType: string;
  sourceId: string | null;
};

type ContactJSON = {
  id: number;
  name?: string | null;
  email?: string | null;
  phone_number?: string | null;
  thumbnail?: string | null;
};

type ContactableInboxJSON = {
  source_id?: string | null;
  inbox: { id: number; name: string; channel_type: string };
};

export const toContactOption = (contact: ContactJSON): ContactOption => ({
  id: contact.id,
  name: contact.name || contact.email || contact.phone_number || `#${contact.id}`,
  email: contact.email ?? null,
  phoneNumber: contact.phone_number ?? null,
  thumbnail: contact.thumbnail || null,
});

export const toInboxOption = (item: ContactableInboxJSON): InboxOption => ({
  id: item.inbox.id,
  name: item.inbox.name,
  channelType: item.inbox.channel_type,
  sourceId: item.source_id ?? null,
});

export const NewConversationService = {
  async findContacts(query: string): Promise<ContactOption[]> {
    const q = query.trim();
    const response = q
      ? await apiService.get<{ payload: ContactJSON[] }>('contacts/search', {
          params: { q, page: 1, sort: '-last_activity_at' },
        })
      : await apiService.get<{ payload: ContactJSON[] }>('contacts', {
          params: { page: 1, sort: '-last_activity_at' },
        });
    return (response.data.payload ?? []).map(toContactOption);
  },

  async contactableInboxes(contactId: number): Promise<InboxOption[]> {
    const response = await apiService.get<{ payload: ContactableInboxJSON[] }>(
      `contacts/${contactId}/contactable_inboxes`,
    );
    return (response.data.payload ?? []).map(toInboxOption);
  },

  async create(params: {
    contactId: number;
    inboxId: number;
    sourceId?: string | null;
    message: string;
  }) {
    // source_id as the web sends it (contact's address on that channel); the
    // server makes one up when it is missing.
    const response = await apiService.post<{ id: number }>('conversations', {
      contact_id: params.contactId,
      inbox_id: params.inboxId,
      ...(params.sourceId ? { source_id: params.sourceId } : {}),
      message: { content: params.message.trim() },
    });
    return response.data.id;
  },
};
