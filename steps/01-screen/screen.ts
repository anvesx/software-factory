/** Stops a run started by someone who may not, or with dangerous text, before any agent reads it. */
import type { Step, StepContext } from '#contracts/handoff/step.ts';
import type { TextFilter } from '#contracts/ports/guards/text-filter.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { ticketHash } from '#packages/fingerprint/hashes.ts';

export function screenStep(deps: {
  /** Ids of the people who may start work now. Asked each time: a role can change. */
  starters: () => Promise<readonly string[]>;
  filter: TextFilter;
}): Step {
  return async ({ run, ticket, evidence }) => {
    // The card's author may be anyone on the board. What counts is who started the run.
    const starters = await deps.starters();
    if (run.ownerId === null || !starters.includes(run.ownerId)) {
      return { kind: 'failed', reason: 'The person who started this run may not start work' };
    }
    const rules = await flaggedRules(deps.filter, ticket);
    if (rules.length > 0) {
      return { kind: 'failed', reason: `The ticket text was flagged: ${rules.join(', ')}` };
    }
    await recordScreening(ticket, evidence);
    return { kind: 'done', note: 'The person and the ticket text passed screening' };
  };
}

/** Rule names only: an excerpt may be the secret itself. */
async function flaggedRules(filter: TextFilter, ticket: Ticket): Promise<string[]> {
  const findings = [...(await filter.check(ticket.title)), ...(await filter.check(ticket.body))];
  return [...new Set(findings.map((finding) => finding.rule))];
}

async function recordScreening(ticket: Ticket, evidence: StepContext['evidence']): Promise<void> {
  const textHash = ticketHash(ticket);
  const last = await evidence.latest('screen-result');
  if (last?.textHash !== textHash) await evidence.add('screen-result', { textHash });
}
