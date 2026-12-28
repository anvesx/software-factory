/** Everything the pull request text is written from: the run's own records, read once. */
import type { EvidenceMap, Plan } from '#contracts/handoff/evidence.ts';
import type { Patch } from '#contracts/handoff/patch.ts';
import type { StepContext } from '#contracts/handoff/step.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import type { Change } from '#packages/git-room/room.ts';

export type Facts = {
  ticket: Ticket;
  patch: Patch;
  changes: Change[];
  /** The command that runs test files; the paths go at the end. */
  testFiles: string[];
  intent: EvidenceMap['intent'] | null;
  diagnosis: EvidenceMap['diagnosis'] | null;
  plan: Plan | null;
  visible: EvidenceMap['visible-tests'] | null;
  /** Hidden tests may only ever be counted. */
  hidden: EvidenceMap['hidden-tests'] | null;
  checks: EvidenceMap['checks'];
  comments: EvidenceMap['plan-comment'][];
  notes: EvidenceMap['steer-note'][];
};

export async function readFacts(
  context: Pick<StepContext, 'ticket' | 'evidence' | 'repo'>,
  made: { patch: Patch; changes: Change[] },
): Promise<Facts> {
  const { ticket, evidence, repo } = context;
  return {
    ...made,
    ticket,
    testFiles: repo.testFiles,
    intent: await evidence.latest('intent'),
    diagnosis: await evidence.latest('diagnosis'),
    plan: await evidence.latest('plan'),
    visible: await evidence.latest('visible-tests'),
    hidden: await evidence.latest('hidden-tests'),
    checks: (await evidence.latest('checks')) ?? [],
    comments: await evidence.all('plan-comment'),
    notes: await evidence.all('steer-note'),
  };
}
