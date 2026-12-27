/** Builds the approved plan text from its study and decision records. */
import type { Facts } from '../facts.ts';
import { approvedPlanLines } from './plan-approved.ts';
import { studyLines } from './plan-study.ts';

export function planSection(facts: Facts): string {
  return [...studyLines(facts), ...approvedPlanLines(facts)].join('\n');
}
