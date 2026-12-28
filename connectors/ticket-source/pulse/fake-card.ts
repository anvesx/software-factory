/** Card builder for the fake Pulse server. */
export const TOKEN = 'pulse_pat_secret123';
export const ANA = 'user-ana';
export type Card = Record<string, unknown> & { id: string };

const usual = {
  'Ticket id': '`A-1`',
  'Kind of work': 'bug-fix',
  'Blocked by': 'nothing',
  'May change only': '`src/a`',
};

/** A card as Pulse sends it. A fact set to `null` is left out. */
export function card(id: string, facts: Record<string, string | null> = {}, changes = {}): Card {
  const lines = Object.entries({ ...usual, 'Ticket id': `\`${id}\``, ...facts })
    .filter(([, value]) => value !== null)
    .map(([name, value]) => `- **${name}:** ${value}`);
  return {
    id: `card-${id}`,
    title: `${id} Fix the thing`,
    description: `## Why\n\nBecause.\n\n## Facts\n\n${lines.join('\n')}`,
    status: 'NOT_STARTED',
    creator: { id: ANA, name: 'Ana' },
    ...changes,
  };
}
