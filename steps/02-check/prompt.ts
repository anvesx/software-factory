/** Builds what the agent is told. Everything written by people goes in as outside text. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { outsideText, ticketText } from '#packages/agent-kit/outside-text.ts';
import { VERDICTS } from './verdict.ts';

export type Asked = { ticket: Ticket; answers: EvidenceMap['answer'][]; others: Ticket[] };

const JUDGE = `Judge whether this ticket is clear enough to start work.
Return {"verdict", "goal", "outOfScope", "questions", "reason"}.
"verdict" is one of: ${VERDICTS.join(', ')}. "copy" means another open ticket asks for the same.
"goal" is one sentence, needed when clear. "outOfScope" is a list of text.
"questions" is needed when too-vague: 1 to 3 questions, each one line.
"reason" is needed for any verdict other than clear and too-vague.`;

const SCOPE = `A person has confirmed that this ticket should be done. Do not judge it again.
Return {"goal", "outOfScope"}: "goal" is one sentence, "outOfScope" is a list of text.`;

const LIMITS = 'Do not read code, change anything or close a ticket.';

export function judgePrompt(asked: Asked): string {
  return promptFor(JUDGE, asked);
}

function promptFor(job: string, { ticket, answers, others }: Asked): string {
  const open = others.filter((other) => other.id !== ticket.id && other.status !== 'closed');
  const list = open.map((other) => `${other.id}: ${other.title}`).join('\n');
  return [
    job,
    LIMITS,
    ticketText(ticket),
    ...answers.map(({ author, text }) => outsideText('answer', `${author}: ${text}`)),
    outsideText('other-open-tickets', list),
  ].join('\n\n');
}

export function scopePrompt(asked: Asked): string {
  return promptFor(SCOPE, asked);
}
