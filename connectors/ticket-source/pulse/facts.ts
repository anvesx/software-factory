/** Reads the Facts list of a card, with every line that belongs to each fact. */
export const FACTS = ['Ticket id', 'Kind of work', 'Blocked by', 'May change only'] as const;
export type FactName = (typeof FACTS)[number];

/** Facts for people. The factory knows them but does not read them. */
const FOR_PEOPLE = ['Repository', 'Blocks', 'Commit on main'];

const BULLET = /^(?:[-*+]|\d+[.)]) /;
// Any bullet, bold or not, so a second line for a fact cannot go unnoticed.
const FACT = new RegExp(
  `^(?:(?:[-*+]|\\d+[.)]) )?(?:\\*\\*|__)? ?(${[...FACTS, ...FOR_PEOPLE].join('|')}) ?(?:\\*\\*|__)? ?:(?:\\*\\*|__)?(.*)$`,
  'i',
);

function joined(value: string, line: string): string {
  const item = line.replace(BULLET, '');
  if (!value) return item;
  const comma = BULLET.test(line) && !value.endsWith(',') ? ',' : '';
  return `${value}${comma} ${item}`;
}

export type Facts = { values: Record<FactName, string[]>; stray: string[] };

/**
 * Every value written for each fact. An unknown line joins the fact above it, whose reader then
 * refuses it. With no such fact it is `stray`. So no line, such as an exception, is lost.
 */
export function factsIn(list: string): Facts {
  const values = Object.fromEntries(FACTS.map((name) => [name, [] as string[]])) as Facts['values'];
  const stray: string[] = [];
  let open: string[] | undefined;
  for (const raw of list.split('\n')) {
    // One space at most, so no pattern here or later can slow down on a long gap.
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    const [, label, rest = ''] = line.match(FACT) ?? [];
    if (label) {
      const name = FACTS.find((each) => each.toLowerCase() === label.toLowerCase());
      open = name && values[name];
      open?.push(rest.trim());
    } else if (open) {
      open.push(joined(open.pop() ?? '', line));
    } else {
      stray.push(line);
    }
  }
  return { values, stray };
}
