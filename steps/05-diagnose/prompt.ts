/** Tells the agent its one job: read the code and say where the change belongs. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { outsideText, ticketText } from '#packages/agent-kit/outside-text.ts';

export function diagnosePrompt(
  ticket: Ticket,
  intent: EvidenceMap['intent'],
  answers: EvidenceMap['answer'][],
): string {
  const cause =
    ticket.type === 'bug-fix'
      ? 'why the bug happens'
      : 'what exists now and what is missing for this ticket';
  return [
    'Read the code in this folder and find where the change for this ticket belongs.',
    ticketText(ticket),
    outsideText('intent', `Goal: ${intent.goal}\nOut of scope: ${intent.outOfScope.join('; ')}`),
    outsideText('answers', answers.map((a) => `${a.author}: ${a.text}`).join('\n') || 'none'),
    outsideText('allowed-paths', ticket.allowedPaths.join('\n')),
    'Return {"cause": "...", "files": ["path/from/the/repo/root"]}.',
    `"cause" says ${cause}.`,
    '"files" lists 1 to 12 files that exist now, at least one inside the allowed paths.',
    'If the change needs a new file there instead, add "newFile": true and list the files you read.',
    'Do not fix anything and do not write a plan.',
  ].join('\n\n');
}
