/** What each test writer is told. The hidden writer never sees the plan or the diagnosis. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { outsideText, ticketText } from '#packages/agent-kit/outside-text.ts';
import { MOST_COPIES, MOST_TEST_FILES } from './answer.ts';

type Brief = { ticket: Ticket; repoFiles: string[] };

const SHAPE = '{"files":[{"path":"...","content":"..."}],"names":["exact test name"]}';

const TAKEN =
  'a path listed in repo-files is taken, and new tests for a file that already has a test file ' +
  'go in a new file with a different name.';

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
    `Each path must be a new file: ${TAKEN} "names" lists every test by its exact name: ${SHAPE}`,
  ].join('\n\n');
}

function goal({ ticket }: Brief): string {
  return ticket.type === 'test-backfill'
    ? 'The code already works, so every test must pass on it.'
    : 'The change is not made yet, and every test must load and run on today’s code. ' +
        'A test of new behaviour must fail today. A test of what must stay the same must pass today, and must assert the right result. ' +
        'Never assert a wrong result to make a test fail. At least one test must fail today. ' +
        'A test must fail on an assertion, not on a crash, so for a function that does not exist yet, assert first that it exists. ' +
        'When today’s code throws, put the call inside an assertion that it does not throw, such as ' +
        'await assert.doesNotReject(async () => call()), or assert.doesNotThrow for a synchronous call, ' +
        'so that the throw is a failed assertion.';
}

function rules({ ticket, repoFiles }: Brief, most = MOST_TEST_FILES): string {
  return [
    ticketText(ticket),
    `A test file is in a test, tests or __tests__ folder, or ends in .test.<ext> or .spec.<ext>.`,
    `It must be inside one of: ${ticket.allowedPaths.join(', ')}.`,
    outsideText('repo-files', repoFiles.join('\n')),
    `Write at most ${most} files. Change no file yourself.`,
  ].join('\n\n');
}

export function hiddenPrompt(brief: Brief): string {
  return [
    'Write tests from the ticket alone. The builder will never see them. Do not write the change.',
    goal(brief),
    rules(brief),
    `Each path must be a new file with "hidden" in its file name: ${TAKEN} Answer as ${SHAPE}`,
  ].join('\n\n');
}

export function copiesPrompt(brief: Brief): string {
  return [
    'Write broken copies of source files, to prove that tests of this ticket can fail.',
    'Each copy is a whole existing source file with one bug in the behaviour the ticket names.',
    'It must still load. Do not write tests.',
    'Together the copies must break every example the ticket names, with one bug in each copy.',
    rules(brief, MOST_COPIES),
    'Answer as {"files":[{"path":"existing source file","content":"the broken file"}]}',
  ].join('\n\n');
}
