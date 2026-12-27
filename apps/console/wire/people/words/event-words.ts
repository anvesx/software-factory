/** Says in plain words what an admin changed. The history keeps short notes such as `active to false`. */
import { roleName } from '../person-row.ts';

const PLAIN: Record<string, string> = {
  invite: 'Invited',
  'active to true': 'Switched on',
  'active to false': 'Switched off',
};

const ROLE_CHANGE = /^role to (\w+)$/;

function plainChange(change: string): string {
  const role = ROLE_CHANGE.exec(change)?.[1];
  return role ? `Role set to ${roleName(role)}` : (PLAIN[change] ?? change);
}

export const eventWords = (note: string): string => note.split(', ').map(plainChange).join(', ');
