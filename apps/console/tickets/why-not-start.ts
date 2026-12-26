/** The one reason a ticket cannot be started now, or null when it can. */
import type { RunStatus } from '#contracts/api/console.ts';
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import type { AppState } from '../view.ts';

const OVER: readonly RunStatus[] = ['done', 'failed', 'stopped'];

export function whyNotStart(state: AppState, ticket: Ticket): string | null {
  if (ticket.status === 'closed') return 'Already closed';
  if (ticket.status !== 'ready') return 'Not ready yet';
  // A blocker that is not in the list cannot be shown to be closed, so it counts as open.
  const open = ticket.blockedBy.filter(
    (id) => !state.tickets.some((other) => other.id === id && other.status === 'closed'),
  );
  if (open.length) return `Blocked by ${open.join(', ')}`;
  if (state.runs.some((run) => run.ticketId === ticket.id && !OVER.includes(run.status))) {
    return 'A run is already going';
  }
  return state.allowed.includes('start') ? null : 'You may not start tickets';
}
