/** Reads the agent's answer about a ticket and refuses one the step cannot act on. */
import { asObject, textField, textList } from '#packages/agent-kit/read-fields.ts';

export const VERDICTS = [
  'clear',
  'too-vague',
  'copy',
  'already-fixed',
  'not-possible',
  'not-allowed',
] as const;

export type Intent = { goal: string; outOfScope: string[] };
export type Verdict =
  | ({ verdict: 'clear' } & Intent)
  | { verdict: 'too-vague'; questions: string[] }
  | { verdict: 'doubt'; name: string; reason: string };

/** After an answer no more questions are asked, so none are checked. */
export function readVerdict(value: unknown, answered: boolean): Verdict {
  const answer = asObject(value);
  const name = textField(answer, 'verdict');
  if (!VERDICTS.some((known) => known === name)) {
    throw new Error(`"verdict" must be one of ${VERDICTS.join(', ')}`);
  }
  if (name === 'clear') return { verdict: name, ...readIntent(answer) };
  if (name === 'too-vague') {
    return { verdict: name, questions: answered ? [] : readQuestions(answer) };
  }
  return { verdict: 'doubt', name, reason: textField(answer, 'reason') };
}

export function readIntent(value: unknown): Intent {
  const answer = asObject(value);
  return { goal: textField(answer, 'goal'), outOfScope: textList(answer, 'outOfScope') };
}

function readQuestions(answer: Record<string, unknown>): string[] {
  const questions = textList(answer, 'questions');
  const oneLine = questions.every((question) => question.trim() && !question.includes('\n'));
  if (questions.length < 1 || questions.length > 3 || !oneLine) {
    throw new Error('"questions" must hold 1 to 3 questions, each one line');
  }
  return questions;
}
