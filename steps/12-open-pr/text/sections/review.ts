/** Joins the change summary and the concrete review instructions. */
import type { Facts } from '../facts.ts';
import { changeLines } from './review-changes.ts';
import { reviewLines } from './review-steps.ts';

export function reviewSection(facts: Facts): string {
  return [...changeLines(facts), ...reviewLines(facts)].join('\n');
}
