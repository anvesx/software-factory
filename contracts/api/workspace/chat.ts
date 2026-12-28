/** The append-only chat timeline for a private thread. */
export type ChatMode = 'steer' | 'question' | 'answer' | 'saved';
export type ChatMessage = {
  id: string;
  seq: number;
  from: 'person' | 'agent';
  author: string | null;
  text: string;
  about: string | null;
  at: string;
  sentAs: ChatMode | null;
};
export type ComposerState = {
  mode: ChatMode;
  can: boolean;
  reason: string | null;
  hint: string;
  planHash: string | null;
};
export type ThreadMessages = {
  messages: ChatMessage[];
  readIds: string[];
  older: boolean;
  asking: string[];
  answering: boolean;
  composer: ComposerState;
};
export type NewMessage = {
  clientId: string;
  text: string;
  mode: ChatMode;
  planHash?: string;
};
