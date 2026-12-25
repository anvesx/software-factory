/** Where tickets live. Local: files in `tickets/`. Later: Pulse. */

export const WORK_TYPES = ['bug-fix', 'test-backfill', 'small-feature'] as const;
export type WorkType = (typeof WORK_TYPES)[number];

export type Ticket = {
  id: string;
  title: string;
  body: string;
  type: WorkType;
  requester: string;
  status: 'todo' | 'ready' | 'closed';
  blockedBy: string[];
  /** Folders or files the change may touch. Nothing outside them is accepted. */
  allowedPaths: string[];
};

export interface TicketSource {
  list(): Promise<Ticket[]>;
  /** Throws `TicketNotFound` when the id is unknown. */
  get(id: string): Promise<Ticket>;
  comment(id: string, author: string, text: string): Promise<void>;
  close(id: string): Promise<void>;
}

export class TicketNotFound extends Error {
  constructor(id: string) {
    super(`No ticket has the id ${id}`);
    this.name = 'TicketNotFound';
  }
}
