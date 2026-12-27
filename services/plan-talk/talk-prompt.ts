/** Builds the prompt for the agent that talks with a person about a waiting plan. */
import type { EvidenceLog } from '#contracts/handoff/evidence.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { outsideText, ticketText } from '#packages/agent-kit/outside-text.ts';
import { planFile } from '#packages/plan-text/plan-file.ts';

const RULES = [
  'You help a person improve the plan of a code change.',
  'The code is in the current folder. Look it up before you state something about it.',
  'Name the file and line you refer to.',
  'Say plainly when the plan is wrong and what should change. Say when you do not know.',
  'You cannot change files or the plan. The person can press "Ask for a new plan".',
  'The hidden tests are not known to you. Never guess them.',
  'Answer the question in short Markdown under 250 words.',
].join('\n');

/** Older messages are left out, so a long talk does not make every answer dearer. */
const MESSAGES = 20;

type Parts = { ticket: Ticket; evidence: EvidenceLog; planHash: string };

export async function talkPrompt({ ticket, evidence, planHash }: Parts): Promise<string> {
  const comments = (await evidence.all('plan-comment')).filter((c) => c.planHash === planHash);
  const chat = (await evidence.all('plan-chat')).filter((m) => m.planHash === planHash);
  const recent = chat.slice(-MESSAGES);
  return [
    RULES,
    ticketText(ticket),
    outsideText('plan', await planFile(ticket.id, ticket.title, evidence)),
    ...comments.map((c) =>
      outsideText('comment', `${c.author}, on "${c.section}"${quoted(c.quote)}: ${c.text}`),
    ),
    ...recent.slice(0, -1).map((m) => outsideText('message', `${m.author ?? 'You'}: ${m.text}`)),
    outsideText('question', recent.at(-1)?.text ?? ''),
  ].join('\n\n');
}

const quoted = (quote: string) => (quote === '' ? '' : `, about the words "${quote}"`);
