/** Shared helper for ordinary card tests. */
import { ANA } from '../fake-card.ts';

export const ordinary = (title: string, changes = {}) => ({
  id: `card-${title}`,
  title,
  description: 'Just a task',
  status: 'NOT_STARTED',
  creator: { id: ANA, name: 'Ana' },
  ...changes,
});
