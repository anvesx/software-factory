/** Where tickets live. Local: files in `tickets/`. Later: Pulse. */

export const WORK_TYPES = ['bug-fix', 'test-backfill', 'small-feature'] as const;
export type WorkType = (typeof WORK_TYPES)[number];

/** Where the card asks the work to go. Null: the card does not say, so the person's setup decides. */
export type Target = { repository: string | null; branch: string | null };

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
  target: Target;
};

/** A text file that goes with a comment, for example `V1-900-plan.md`. */
export type NoteFile = { name: string; text: string };

export interface TicketSource {
  list(): Promise<Ticket[]>;
  /** Throws `TicketNotFound` when the id is unknown. */
  get(id: string): Promise<Ticket>;
  comment(id: string, author: string, text: string, file?: NoteFile): Promise<void>;
  close(id: string): Promise<void>;
}

export class TicketNotFound extends Error {
  constructor(id: string) {
    super(`No ticket has the id ${id}`);
    this.name = 'TicketNotFound';
  }
}
