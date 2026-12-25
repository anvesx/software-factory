/** What each test writer is told. The hidden writer never sees the plan or the diagnosis. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import { outsideText, ticketText } from '#packages/agent-kit/outside-text.ts';

type Brief = { ticket: Ticket; repoFiles: string[] };

const SHAPE = '{"files":[{"path":"...","content":"..."}],"names":["exact test name"]}';

function rules({ ticket, repoFiles }: Brief): string {
  return [
    ticketText(ticket),
    `A test file is in a test, tests or __tests__ folder, or ends in .test.<ext> or .spec.<ext>.`,
    `It must be inside one of: ${ticket.allowedPaths.join(', ')}.`,
    outsideText('repo-files', repoFiles.join('\n')),
    'Write at most 4 files. Change no file yourself.',
  ].join('\n\n');
}

const goal = ({ ticket }: Brief) =>
  ticket.type === 'test-backfill'
    ? 'The code already works, so every test must pass on it.'
    : 'The change is not made yet, so every test must load and fail on today’s code.';

export function visiblePrompt(
  brief: Brief,
  plan: EvidenceMap['plan'],
  diagnosis: EvidenceMap['diagnosis'],
): string {
  return [
    'Write the tests for this ticket. Do not write the change.',
    goal(brief),
    rules(brief),
    outsideText('plan', `${plan.summary}\n${plan.steps.join('\n')}`),
    outsideText('diagnosis', diagnosis.cause),
    `Each path must be a new file. "names" lists every test by its exact name: ${SHAPE}`,
  ].join('\n\n');
}

export function hiddenPrompt(brief: Brief): string {
  return [
    'Write tests from the ticket alone. The builder will never see them. Do not write the change.',
    goal(brief),
    rules(brief),
    `Each path must be a new file with "hidden" in its file name: ${SHAPE}`,
  ].join('\n\n');
}

export function copiesPrompt(brief: Brief): string {
  return [
    'Write broken copies of source files, to prove that tests of this ticket can fail.',
    'Each copy is a whole existing source file with one bug in the behaviour the ticket names.',
    'It must still load. Do not write tests.',
    rules(brief),
    'Answer as {"files":[{"path":"existing source file","content":"the broken file"}]}',
  ].join('\n\n');
}
