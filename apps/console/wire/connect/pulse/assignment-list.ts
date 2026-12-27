/** Display the assigned cards with their outcome. */
import type { Assignment } from '#contracts/ports/work/assignments.ts';
import { htmlEscape } from '../../words/escape.ts';

export const assignmentList = (assignments: readonly Assignment[]): string => {
  if (assignments.length === 0) return '<p class="txt">No cards assigned.</p>';
  return `<ul class="feed">${assignments.map(cardLine).join('')}</ul>`;
};

const cardLine = (card: Assignment): string => {
  const id = htmlEscape(card.ticketId);
  // Many boards write the id into the title too. It is already shown beside it.
  const title = htmlEscape(card.title.replace(`${card.ticketId} `, ''));
  let outcome: string;

  switch (card.outcome) {
    case 'started':
      outcome = 'Run started';
      break;
    case 'refused':
      outcome = htmlEscape(card.reason ?? 'No reason given');
      break;
    case 'seen':
      outcome = 'It was assigned before you connected, so no run was started';
      break;
    case 'pending':
      outcome = 'A run starts within a minute';
      break;
    default:
      outcome = 'Unknown outcome';
  }

  return `<li><small>${id}</small><span>${title} — ${outcome}</span></li>`;
};
