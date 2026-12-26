/** Remembers which cards are assigned, so each new assignment starts exactly one run. */

export type Assignment = {
  userId: string;
  ticketId: string;
  title: string;
  assigned: boolean;
  /** `seen` cards were already assigned when the board was connected, so they do not start by themselves. */
  outcome: 'seen' | 'pending' | 'started' | 'refused';
  runId: string | null;
  /** Why no run was started. */
  reason: string | null;
  at: string;
};

export type AssignedCard = { ticketId: string; title: string };

export interface Assignments {
  /**
   * Saves which cards are assigned right now. The first call after `forget` marks them `seen`.
   * Returns every `pending` one, also those left over from a stop halfway.
   */
  sync(userId: string, cards: AssignedCard[]): Promise<Assignment[]>;
  started(userId: string, ticketId: string, runId: string): Promise<void>;
  refused(userId: string, ticketId: string, reason: string): Promise<void>;
  list(userId: string): Promise<Assignment[]>;
  /** Called when the person connects another project or another Pulse person. */
  forget(userId: string): Promise<void>;
}

/** The side of a ticket source that knows who each card is assigned to. */
export interface AssignmentFeed {
  /** Open cards assigned to this person, read fresh. A card that cannot be read has a `problem`. */
  assignedTo(personId: string): Promise<(AssignedCard & { problem: string | null })[]>;
}
