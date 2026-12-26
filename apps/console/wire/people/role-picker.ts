/** Five buttons, one for each role, with the chosen one pressed in. */
import type { Role } from '#contracts/api/console.ts';
import { roleName } from './person-row.ts';

const ROLES: readonly Role[] = ['viewer', 'requester', 'approver', 'owner', 'admin'];

/** `action` is what a button asks for. The role is added to its end. */
export function rolePicker(action: string, chosen: string | null): string {
  const buttons = ROLES.map((role) => {
    const isChosen = role === chosen;
    return (
      `<button type="button" class="btn${isChosen ? ' pri' : ''}" data-do="${action}:${role}" ` +
      `aria-pressed="${isChosen}">${roleName(role)}</button>`
    );
  });
  return `<div class="acts" role="group" aria-label="Role">${buttons.join('')}</div>`;
}
