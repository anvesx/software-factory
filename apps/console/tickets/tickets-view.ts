/** The ticket list: what each ticket is, and the button that starts a run for it. */
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import { type AppState, esc, type View } from '../view.ts';
import { whyNotStart } from './why-not-start.ts';

function row(state: AppState, ticket: Ticket): string {
  const reason = whyNotStart(state, ticket);
  const action = reason
    ? `<span class="why">${esc(reason)}</span>`
    : `<button type="button" class="btn pri" data-do="start" data-value="${esc(ticket.id)}">` +
      'Start</button>';
  const blockers = ticket.blockedBy.join(', ') || 'none';
  const tone = reason ? '' : 'ice';
  return (
    `<div class="prow" style="grid-template-columns:14px 1fr auto"><i class="dot ${tone}"></i>` +
    `<div class="pt"><strong>${esc(ticket.title)}</strong>` +
    `<small>${esc(ticket.id)} · ${esc(ticket.type)} · ${esc(ticket.status)}` +
    ` · blockers: ${esc(blockers)}</small></div>${action}</div>`
  );
}

export const ticketsView: View = (state) => {
  const startable = state.tickets.filter((ticket) => whyNotStart(state, ticket) === null);
  const rest = state.tickets.filter((ticket) => whyNotStart(state, ticket) !== null);
  const rows = [...startable, ...rest].map((ticket) => row(state, ticket)).join('');
  const empty =
    '<p>No tickets yet. Add a markdown file to the tickets folder and it shows up here.</p>';
  return `<div class="sec"><div class="lab">Tickets · ${state.tickets.length}</div>${rows || empty}</div>`;
};
