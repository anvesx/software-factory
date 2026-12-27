/** Reads the ticket to start, and refuses one that is not ready or still waits for another. */
import { BadRequest, NotFound } from '#contracts/api/http.ts';
import type { Ticket, TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { TicketNotFound } from '#contracts/ports/work/ticket-source.ts';

export async function readyTicket(tickets: TicketSource, ticketId: string): Promise<Ticket> {
  const ticket = await tickets.get(ticketId).catch((error: unknown) => {
    throw error instanceof TicketNotFound ? new NotFound(error.message) : error;
  });
  if (ticket.status !== 'ready')
    throw new BadRequest(`Ticket ${ticketId} is ${ticket.status}, not ready`);
  for (const blocker of ticket.blockedBy) {
    if (!(await isClosed(tickets, blocker))) {
      throw new BadRequest(`Ticket ${ticketId} waits for ${blocker}, which is not closed`);
    }
  }
  return ticket;
}

async function isClosed(tickets: TicketSource, ticketId: string): Promise<boolean> {
  // A blocker that does not exist is not closed either.
  const found = await tickets.get(ticketId).catch((error: unknown) => {
    if (error instanceof TicketNotFound) return null;
    throw error;
  });
  return found?.status === 'closed';
}
