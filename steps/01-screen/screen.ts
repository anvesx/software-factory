/** Stops a ticket from an unlisted person, or with dangerous text, before any agent reads it. */
import type { Step } from '#contracts/handoff/step.ts';
import type { TextFilter } from '#contracts/ports/text-filter.ts';
import { ticketHash } from '#packages/fingerprint/hashes.ts';

export function screenStep(deps: { requesters: readonly string[]; filter: TextFilter }): Step {
  const listed = new Set(deps.requesters.map((email) => email.toLowerCase()));

  return async ({ ticket, evidence }) => {
    // `Run` holds no requester, so only the ticket's can be checked here.
    if (!listed.has(ticket.requester.toLowerCase())) {
      return { kind: 'failed', reason: `${ticket.requester} may not start work` };
    }

    const findings = [
      ...(await deps.filter.check(ticket.title)),
      ...(await deps.filter.check(ticket.body)),
    ];
    if (findings.length > 0) {
      // Rule names only: an excerpt may be the secret itself.
      const rules = [...new Set(findings.map((finding) => finding.rule))];
      return { kind: 'failed', reason: `The ticket text was flagged: ${rules.join(', ')}` };
    }

    const textHash = ticketHash(ticket);
    const last = await evidence.latest('screen-result');
    if (last?.textHash !== textHash) await evidence.add('screen-result', { textHash });
    return { kind: 'done', note: 'The requester and the ticket text passed screening' };
  };
}
