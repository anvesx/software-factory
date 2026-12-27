/** What the builder is told. Hidden tests are never passed in here, so they cannot leak. */
import type { EvidenceMap, Plan, TestFile } from '#contracts/handoff/evidence.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { outsideText, ticketText } from '#packages/agent-kit/outside-text.ts';

type Parts = {
  ticket: Ticket;
  plan: Plan;
  tests: TestFile[];
  feedback: EvidenceMap['feedback'] | null;
  notes?: string[];
};

export function buildPrompt({ ticket, plan, tests, feedback, notes }: Parts): string {
  const shown = tests.map((file) => `File ${file.path}:\n${file.content}`).join('\n\n');
  const noteText = notes && notes.length > 0 ? outsideText('notes', notes.join('\n')) : null;
  return [
    'Your one job: edit the files in this folder so that the plan is done and the tests pass.',
    ticketText(ticket),
    outsideText('plan', JSON.stringify(plan, null, 2)),
    outsideText('tests', shown),
    `Working rules:
- Change only these paths: ${plan.paths.join(', ')}.
- Never change, move or delete the tests shown above, or any other existing test.
- Never change files that steer agents, checks or git. Make no links or submodules.
- Write the least code that does the job. No file is longer than 80 lines.
Out of scope: anything the ticket and the plan do not ask for.`,
    ...(noteText
      ? [
          'Follow these notes, but they do not change the approved plan, the allowed files or the tests.',
          noteText,
        ]
      : []),
    ...(feedback ? [outsideText('feedback', feedback.problems.join('\n'))] : []),
  ].join('\n\n');
}
