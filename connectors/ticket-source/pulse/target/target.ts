/** Reads where a card says its work goes: `Repository: owner/name` and `Branch: name`. */
import type { Target } from '#contracts/ports/work/ticket-source.ts';

type Bad = (reason: string) => never;
type Label = keyof Target;

const BULLET = /^(?:[-*+]|\d+[.)]) /;
// The colon may be inside or outside the bold marks.
const LABEL = /^(?:\*\*|__)?(repository|branch) ?(?::(?:\*\*|__)?|(?:\*\*|__) ?:)(.*)$/i;
const FENCE = /^(?:```|~~~)/;

export function targetIn(text: string, bad: Bad): Target {
  const found: Record<Label, string[]> = { repository: [], branch: [] };
  for (const line of linesOutsideCode(text)) {
    const [, label, value = ''] = line.replace(BULLET, '').match(LABEL) ?? [];
    if (label) found[label.toLowerCase() as Label].push(withoutCodeMarks(value.trim()));
  }
  return {
    // GitHub ignores case in a repo's name. Git does not in a branch's.
    repository: only('Repository', found.repository, (name) => name.toLowerCase(), bad),
    branch: only('Branch', found.branch, (name) => name, bad),
  };
}

/** An example in a code block is not an instruction. */
function linesOutsideCode(text: string): string[] {
  const outside: string[] = [];
  let fence: string | undefined;
  for (const raw of text.split('\n')) {
    // One space at most, so no pattern can slow down on a long gap.
    const line = raw.replace(/\s+/g, ' ').trim();
    const mark = line.match(FENCE)?.[0];
    if (fence === undefined && mark === undefined) outside.push(line);
    if (fence === undefined) fence = mark;
    else if (mark === fence) fence = undefined;
  }
  return outside;
}

function withoutCodeMarks(value: string): string {
  return (value.match(/^`([^`]*)`$/)?.[1] ?? value).trim();
}

/** The one value written for a label, or null when the card does not have it. */
function only(name: string, values: string[], same: (value: string) => string, bad: Bad) {
  if (values.includes('')) bad(`"${name}" has no value`);
  if (new Set(values.map(same)).size > 1) bad(`"${name}" is written twice with different values`);
  return values[0] ?? null;
}
