/** A text filter that runs on this machine and refuses only the plain cases. */
import type { TextFilter, TextFinding } from '#contracts/ports/guards/text-filter.ts';
import type { Rule } from './rules.ts';
import { rules } from './rules.ts';

// An invisible character shown as itself would tell the reader nothing.
const visible = (text: string) =>
  text.replace(/[^\P{Cf}]/gu, (hidden) => `U+${hidden.codePointAt(0)?.toString(16).toUpperCase()}`);

function excerpt(rule: Rule, match: RegExpExecArray): string {
  if (rule.secret) return `${(match[1] ?? match[0]).slice(0, 4)}...`;
  return visible(match[0]).slice(0, 40);
}

/** One finding for each rule that matches: the first match is enough to refuse the text. */
function find(text: string): TextFinding[] {
  return rules.flatMap((rule) => {
    const match = rule.pattern.exec(text);
    return match ? [{ rule: rule.name, excerpt: excerpt(rule, match) }] : [];
  });
}

export function localRules(): TextFilter {
  return { check: async (text) => find(text) };
}
