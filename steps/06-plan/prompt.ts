/** Words the one question the planning agent is asked. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { StepContext } from '#contracts/handoff/step.ts';
import { outsideText, ticketText } from '#packages/agent-kit/outside-text.ts';

type Known = {
  intent: EvidenceMap['intent'];
  diagnosis: EvidenceMap['diagnosis'];
  answers: EvidenceMap['answer'][];
  notes: EvidenceMap['plan-note'][];
};

const TESTS_ARE_WRITTEN_ELSEWHERE =
  'Another step writes the tests, and existing tests cannot change: name no test file in "paths" or "steps".';

export function planPrompt({ ticket, repo }: StepContext, known: Known): string {
  const { intent, diagnosis, answers, notes } = known;
  return [
    'Write the plan for this change. A person approves it, and the change may touch only its files.',
    'Read the code in this folder. Do not write code or tests, and do not approve anything.',
    ticketText(ticket),
    outsideText('intent', JSON.stringify(intent)),
    outsideText('diagnosis', JSON.stringify(diagnosis)),
    ...answers.map((each) => outsideText('answer', `${each.author}: ${each.text}`)),
    ...notes.map((each) => outsideText('plan-note', `${each.author}: ${each.text}`)),
    'Return {"summary": string, "steps": string[], "paths": string[]}.',
    'summary: 1 to 600 characters. steps: 1 to 12. paths: 1 to 12 files or folders to change.',
    `Each path is inside one of ${JSON.stringify(ticket.allowedPaths)} and outside ${JSON.stringify(repo.protectedPaths)}.`,
    'A path has no trailing /, "..", "*" or spaces.',
    ...(ticket.type === 'test-backfill' ? [] : [TESTS_ARE_WRITTEN_ELSEWHERE]),
  ].join('\n\n');
}
