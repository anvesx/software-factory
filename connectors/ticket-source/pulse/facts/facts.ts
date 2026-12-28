/** Reads the Facts list of a card, with every line that belongs to each fact. */
const FACTS = ['Ticket id', 'Kind of work', 'Blocked by', 'May change only'] as const;
export type FactName = (typeof FACTS)[number];

/** Repository and Branch set the target. Blocks and Commit on main are for people. */
const FOR_PEOPLE = ['Repository', 'Branch', 'Blocks', 'Commit on main'];

const BULLET = /^(?:[-*+]|\d+[.)]) /;
// Any bullet, bold or not, so a second line for a fact cannot go unnoticed.
const FACT = new RegExp(
  `^(?:(?:[-*+]|\\d+[.)]) )?(?:\\*\\*|__)? ?(${[...FACTS, ...FOR_PEOPLE].join('|')}) ?(?:\\*\\*|__)? ?:(?:\\*\\*|__)?(.*)$`,
  'i',
);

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
    open = readLine(raw, values, stray, open);
  }
  return { values, stray };
}

/** Adds one line to the facts, and returns the fact that the next line may still belong to. */
function readLine(
  raw: string,
  values: Facts['values'],
  stray: string[],
  open: string[] | undefined,
): string[] | undefined {
  // One space at most, so no pattern here or later can slow down on a long gap.
  const line = raw.replace(/\s+/g, ' ').trim();
  if (!line) return open;
  const [, label, rest = ''] = line.match(FACT) ?? [];
  if (label) {
    const name = FACTS.find((each) => each.toLowerCase() === label.toLowerCase());
    const next = name && values[name];
    next?.push(rest.trim());
    return next;
  }
  if (open) open.push(joined(open.pop() ?? '', line));
  else stray.push(line);
  return open;
}

function joined(value: string, line: string): string {
  const item = line.replace(BULLET, '');
  if (!value) return item;
  const comma = BULLET.test(line) && !value.endsWith(',') ? ',' : '';
  return `${value}${comma} ${item}`;
}
