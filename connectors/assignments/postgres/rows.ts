/** The shape of one saved assignment in Postgres, and how it becomes an Assignment. */
import type { Assignment } from '#contracts/ports/work/assignments.ts';

export type AssignmentRow = {
  user_id: string;
  ticket_id: string;
  title: string;
  assigned: boolean;
  outcome: Assignment['outcome'];
  run_id: string | null;
  reason: string | null;
  at: Date;
};

export const toAssignment = (row: AssignmentRow): Assignment => ({
  userId: row.user_id,
  ticketId: row.ticket_id,
  title: row.title,
  assigned: row.assigned,
  outcome: row.outcome,
  runId: row.run_id,
  reason: row.reason,
  at: row.at.toISOString(),
});
