/** Reads the Facts list of a card, with every line that belongs to each fact. */
export const FACTS = ['Ticket id', 'Kind of work', 'Blocked by', 'May change only'] as const;
export type FactName = (typeof FACTS)[number];

const BULLET = /^\s*(?:[-*+]|\d+[.)])\s+/;
// Any bullet, bold or not, so a second line for a fact cannot go unnoticed.
const FACT = new RegExp(
  `^(?:${BULLET.source.slice(1)})?\\s*(?:\\*\\*|__)?\\s*(${FACTS.join('|')})\\s*(?:\\*\\*|__)?\\s*:(?:\\*\\*|__)?(.*)$`,
  'i',
);
const OTHER_LABEL = /^(?:[-*+]|\d+[.)])\s+\*\*[^*]+(?::\*\*|\*\*\s*:)/;
const HEADING = /^#{1,6}\s/;

function joined(value: string, line: string): string {
  const item = line.replace(BULLET, '').trim();
  if (!value) return item;
  const comma = BULLET.test(line) && !value.endsWith(',') ? ',' : '';
  return `${value}${comma} ${item}`;
}

/** Every value written for each fact. A line that is not clearly something else belongs to it. */
export function factsIn(list: string): Record<FactName, string[]> {
  const found = Object.fromEntries(FACTS.map((name) => [name, [] as string[]]));
  let open: string[] | undefined;
  for (const line of list.split('\n')) {
    const [, label, rest = ''] = line.match(FACT) ?? [];
    const name = FACTS.find((each) => each.toLowerCase() === label?.toLowerCase());
    if (name) {
      open = found[name];
      open?.push(rest.trim());
    } else if (HEADING.test(line) || OTHER_LABEL.test(line)) {
      open = undefined;
    } else if (open && line.trim()) {
      open.push(joined(open.pop() ?? '', line));
    }
  }
  return found as Record<FactName, string[]>;
}
