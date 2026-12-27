/** The pull request's title and text, and the commit message. `sample-pull-request.md` shows one. */
import type { Facts } from './facts.ts';
import { safe } from './safe.ts';
import { planSection } from './text-plan.ts';
import { nextSection, proofSection, whichAiSection } from './text-proof.ts';
import { reviewSection } from './text-review.ts';
import { topTable } from './text-top.ts';

const LONGEST = 60_000;
const CUT_NOTE = '\nThe rest did not fit. Read the whole plan in the factory.\n';
const CODE_END = '```\n';

const subject = (ticket: Facts['ticket']) =>
  `${ticket.id} ${ticket.title.split(/[\r\n]/, 1)[0] ?? ''}`;

const outOfScope = (facts: Facts): string => {
  const items = facts.intent?.outOfScope ?? [];
  if (items.length === 0) return '';
  const lines = ['## Not in this change', ''];
  for (const i of items) lines.push(`- ${safe(i)}`);
  return lines.join('\n');
};

/** GitHub refuses a longer text, so the end is cut at a line and the reader is told. */
const fit = (text: string): string => {
  if (text.length <= LONGEST) return text;
  const kept = text.slice(0, LONGEST - CUT_NOTE.length - CODE_END.length);
  const lines = kept.slice(0, kept.lastIndexOf('\n') + 1);
  const insideCode = lines.split('```').length % 2 === 0;
  return `${lines}${insideCode ? CODE_END : ''}${CUT_NOTE}`;
};

export function pullRequestText(facts: Facts): { title: string; body: string } {
  const title = subject(facts.ticket);
  const firstLine = facts.plan?.summary ?? facts.ticket.title.split(/[\r\n]/, 1)[0] ?? '';
  const parts = [
    `**${safe(firstLine)}**`,
    topTable(facts),
    reviewSection(facts),
    planSection(facts),
    proofSection(facts),
    outOfScope(facts),
    whichAiSection(facts),
    nextSection(),
  ];
  const body = fit(
    `${parts
      .filter((p) => p)
      .join('\n\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()}\n`,
  );
  return { title, body };
}

export function commitMessage(of: {
  ticket: Facts['ticket'];
  run: { id: string };
  approval: { approver: string; planHash: string };
  worker: string;
}): string {
  const labels = {
    Ticket: of.ticket.id,
    'Requested-by': of.ticket.requester,
    'Approved-by': of.approval.approver,
    Run: of.run.id,
    Evidence: of.approval.planHash,
    Model: of.worker,
  };
  const lines = Object.entries(labels).map(
    ([label, value]) => `${label}: ${value.split(/[\r\n]/, 1)[0] ?? ''}`,
  );
  return `${subject(of.ticket)}\n\n${lines.join('\n')}`;
}
