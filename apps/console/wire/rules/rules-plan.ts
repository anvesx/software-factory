/** Rules that show the buttons for the plan panel. */
import type { Facts } from '../runs/facts.ts';
import type { Rule } from '../words/rule.ts';

const PLAN_BTN = '<button type="button" class="btn" data-do="plan">Read the whole plan</button>';

const PLAN_RULE: Rule = [
  /<h2>The plan for .*?<\/ol>/gs,
  (_facts: Facts, found: string) => `${found}<div class="acts">${PLAN_BTN}</div>`,
];

const HEAD_RULE: Rule = [
  /<button type="button" class="btn " data-do="takeover">/g,
  (facts: Facts, found: string) =>
    facts.steps > 0
      ? `<button type="button" class="btn " data-do="plan">Plan</button>${found}`
      : found,
];

export const planRules: Rule[] = [PLAN_RULE, HEAD_RULE];
