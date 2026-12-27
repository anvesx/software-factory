/** Reads a study from the agent's JSON, and says in one sentence what is wrong with a bad one. */
import { z } from 'zod';
import type { PlanStudy } from '#contracts/handoff/plan-study.ts';
import { PlanStudySchema } from './study-shape.ts';

export function readStudy(value: unknown): PlanStudy {
  try {
    return PlanStudySchema.parse(value);
  } catch (error) {
    if (!(error instanceof z.ZodError)) throw error;
    throw new Error(refusalFor(error.issues[0]));
  }
}

function refusalFor(issue: z.ZodError['issues'][number] | undefined): string {
  if (!issue) return 'Invalid study';
  const where = issue.path.join('.') || 'study';
  if (issue.code === 'too_small') {
    return `"${where}" must hold at least ${issue.minimum} ${countedIn(issue.origin)}`;
  }
  if (issue.code === 'too_big') {
    return `"${where}" must hold 0 to ${issue.maximum} ${countedIn(issue.origin)}`;
  }
  return `"${where}" is ${issue.message}`;
}

function countedIn(origin: string): string {
  return origin === 'string' ? 'characters' : 'entries';
}
