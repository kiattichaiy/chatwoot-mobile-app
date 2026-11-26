import { type Agent } from './Agent';
import { Channel, ConversationPriority, ConversationStatus, UnixTimestamp } from './common';
import { SLA, SLAEvent } from './common/SLA';
import { Contact } from './Contact';
import { Message } from './Message';
import { Team } from './Team';

// SmartBiz: pins from the server (custom/docs/specs/conversation-pins.md "Conversation JSON").
export type ConversationTeamPin = { pinnedBy: { id: number; name: string }; pinnedAt: number };
export type ConversationMyPin = { pinnedAt: number };
// SmartBiz: who answers the chat (ai-staff-takeover.md); absent without an AI on the inbox.
export type ConversationAiMode = 'ai' | 'staff';

export interface Conversation {
  // SmartBiz: absent on servers older than SmartBiz Web 1.23.0.
  teamPin?: ConversationTeamPin | null;
  myPin?: ConversationMyPin | null;
  aiMode?: ConversationAiMode | null;
  aiStaffTimeout?: number;
  aiAvailable?: boolean;
  accountId: number;
  additionalAttributes: ConversationAdditionalAttributes;
  agentLastSeenAt: UnixTimestamp;
  assigneeLastSeenAt: UnixTimestamp;
  canReply: boolean;
  anonymousCaller?: boolean;
  contactLastSeenAt: UnixTimestamp;
  createdAt: UnixTimestamp;
  customAttributes: Record<string, string>;
  firstReplyCreatedAt: UnixTimestamp;
  id: number;
  inboxId: number;
  labels: string[];
  lastActivityAt: UnixTimestamp;
  muted: boolean;
  priority: ConversationPriority;
  snoozedUntil: UnixTimestamp | null;
  status: ConversationStatus;
  unreadCount: number;
  uuid: string;
  waitingSince: UnixTimestamp;

  channel?: Channel;

  messages: Message[];

  lastNonActivityMessage: Message | null;

  meta: ConversationMeta;

  // Deprecated
  timestamp: UnixTimestamp;
  updatedAt?: UnixTimestamp;
  localStatusUpdatedAt?: UnixTimestamp;
  localStatusPreviousStatus?: ConversationStatus;

  slaPolicyId: number | null;

  appliedSla: SLA | null;

  slaEvents: SLAEvent[];
}

export interface ConversationListMeta {
  mineCount: number;
  unassignedCount: number;
  allCount: number;
}

export interface ConversationAdditionalAttributes {
  browser?: {
    deviceName: string;
    browserName: string;
    platformName: string;
    browserVersion: string;
    platformVersion: string;
  };
  referer?: string;
  initiatedAt?: {
    timestamp: string;
  };
  browserLanguage?: string;
  type?: string;
}
export interface ConversationMeta {
  sender: Contact;
  assignee: Agent;
  team: Team | null;
  hmacVerified: boolean | null;
  channel: Channel;
}
