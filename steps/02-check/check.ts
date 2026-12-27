/** Step 2: asks whether a ticket is clear, and records its goal before any work starts. */
import type { Step, StepResult } from '#contracts/handoff/step.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import type { Reader } from './ask-reader.ts';
import { askReader } from './ask-reader.ts';
import type { Asked } from './prompt.ts';
import { judgePrompt, scopePrompt } from './prompt.ts';
import type { Intent, Verdict } from './verdict.ts';
import { readIntent, readVerdict } from './verdict.ts';

type Deps = Reader & { otherTickets: () => Promise<Ticket[]> };
type Unclear = Extract<Verdict, { verdict: 'too-vague' | 'doubt' }>;

export function checkStep(deps: Deps): Step {
  return async ({ ticket, evidence }) => {
    if (await evidence.latest('intent')) return { kind: 'done', note: 'The goal is already set' };
    const answers = await evidence.all('answer');
    const asked = { ticket, answers, others: await deps.otherTickets() };
    const settled = await settleIntent(deps, asked);
    if ('kind' in settled) return settled;
    await evidence.add('intent', settled);
    return { kind: 'done', note: 'The ticket is clear' };
  };
}

/** Gives the goal, or how the step ends when there is none yet. */
async function settleIntent(deps: Reader, asked: Asked): Promise<Intent | StepResult> {
  const answered = asked.answers.length > 0;
  const found = await askReader(deps, judgePrompt(asked), (value) => readVerdict(value, answered));
  if (found.verdict === 'clear') return { goal: found.goal, outOfScope: found.outOfScope };
  if (!answered) return askPerson(found);
  if (found.verdict === 'too-vague') {
    return { kind: 'failed', reason: 'The ticket is still too vague after one answer' };
  }
  return askReader(deps, scopePrompt(asked), readIntent);
}

function askPerson(found: Unclear): StepResult {
  if (found.verdict === 'too-vague') return { kind: 'needs-decision', questions: found.questions };
  const reason = found.reason.replace(/\s+/g, ' ').trim();
  const question = `The check says "${found.name}": ${reason} Confirm this ticket should still be done.`;
  return { kind: 'needs-decision', questions: [question] };
}
