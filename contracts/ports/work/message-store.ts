/** Customer-isolated, append-only messages. */
import type { ChatMessage, ChatMode } from '#contracts/api/workspace/chat.ts';

export type MessageDraft = {
  id: string;
  customerId: string;
  threadId: string;
  clientId: string;
  from: 'person' | 'agent';
  author: string | null;
  text: string;
  about: string | null;
  sentAs: ChatMode | null;
  at: string;
};
export interface MessageStore {
  add(draft: MessageDraft): Promise<ChatMessage>;
  find(customerId: string, threadId: string, clientId: string): Promise<ChatMessage | null>;
  latest(
    customerId: string,
    threadId: string,
    page: { after?: number; before?: number; limit: number },
  ): Promise<ChatMessage[]>;
  countSince(customerId: string, threadId: string, author: string, since: Date): Promise<number>;
}
