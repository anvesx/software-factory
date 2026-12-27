/** Stores what a person says about a plan: a comment on one part, or a question to the agent. */
import { BadRequest } from '#contracts/api/http.ts';
import type { FoundPlan } from './open-plan.ts';
import { remarksOn } from './open-plan.ts';

const MAX_TEXT = 4000;
const MAX_SECTION = 200;
const MAX_QUOTE = 1000;

export type Fields = Record<string, unknown>;

export async function addComment(plan: FoundPlan, author: string, id: string, fields: Fields) {
  const section = trimmed(fields.section);
  if (section === '' || section.length > MAX_SECTION) {
    throw new BadRequest('Say which part of the plan this is about.');
  }
  const quote = trimmed(fields.quote);
  if (quote.length > MAX_QUOTE) throw new BadRequest('Mark a shorter piece of text.');
  const text = whatTheySay(fields.text);
  const planHash = plan.hash;
  await plan.evidence.add('plan-comment', { id, author, section, quote, text, planHash });
}

function whatTheySay(value: unknown): string {
  const text = trimmed(value);
  if (text === '') throw new BadRequest('Write something first.');
  if (text.length > MAX_TEXT) throw new BadRequest('Keep it to 4,000 characters.');
  return text;
}

function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function addQuestion(plan: FoundPlan, author: string, fields: Fields) {
  const text = whatTheySay(fields.text);
  if ((await remarksOn(plan)).answering) {
    throw new BadRequest('The agent is still answering. Wait a moment.');
  }
  await plan.evidence.add('plan-chat', { author, text, planHash: plan.hash });
}
