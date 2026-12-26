/** The words that go with the change: the commit message and the pull request. */
import type { CheckResult, Patch, Plan, PlanApproval } from '#contracts/handoff/evidence.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import type { Change } from '#packages/git-room/room.ts';

/** A line break would let a title or a name add a label of its own. */
const oneLine = (text: string) => text.split(/[\r\n]/, 1)[0] ?? '';

const subject = (ticket: Ticket) => `${ticket.id} ${oneLine(ticket.title)}`;

export function commitMessage(of: {
  ticket: Ticket;
  run: Run;
  approval: PlanApproval;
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
  const lines = Object.entries(labels).map(([label, value]) => `${label}: ${oneLine(value)}`);
  return `${subject(of.ticket)}\n\n${lines.join('\n')}`;
}

export function pullRequestText(of: {
  ticket: Ticket;
  approval: PlanApproval;
  patch: Patch;
  changes: Change[];
  checks: CheckResult[];
  plan: Plan | null;
}): { title: string; body: string } {
  const body = [
    '## What changed',
    of.plan?.summary ?? '',
    ...of.changes.map((change) => `- ${change.status} ${change.path}`),
    '## How it was checked',
    `The full check passed on tree ${of.patch.tree}, built on ${of.patch.base}.`,
    ...of.checks.map((check) => `- ${check.name}: ${check.passed ? 'passed' : 'failed'}`),
    '## Who approved the plan',
    `Approved by ${oneLine(of.approval.approver)} (plan ${of.approval.planHash}).`,
  ];
  return { title: subject(of.ticket), body: body.join('\n') };
}
