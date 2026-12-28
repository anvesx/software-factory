// Decides which console actions each factory role may perform.
import type { Action } from '#contracts/api/actions.ts';
import { ACTIONS } from '#contracts/api/actions.ts';
import type { Role } from '#contracts/api/console.ts';
import { ROLES } from '#contracts/api/console.ts';

const minimumRole: Record<Action, Role> = {
  view: 'viewer',
  start: 'requester',
  answer: 'requester',
  'send-back': 'approver',
  pause: 'approver',
  stop: 'approver',
  steer: 'approver',
  'approve-plan': 'approver',
  'approve-merge': 'owner',
  connect: 'requester',
  'manage-users': 'admin',
  'see-usage': 'admin',
  'stop-factory': 'admin',
};

export function allowedActions(role: Role): Action[] {
  return ACTIONS.filter((action) => can(role, action));
}

export function can(role: Role, action: Action): boolean {
  return ROLES.indexOf(role) >= ROLES.indexOf(minimumRole[action]);
}

export function roleOf(people: Record<string, Role>, email: string): Role | null {
  const normalized = new Set<string>();
  const target = email.trim().toLowerCase();
  let found: Role | null = null;

  for (const [person, role] of Object.entries(people)) {
    const key = person.trim().toLowerCase();
    if (normalized.has(key)) {
      const error = new Error(`Duplicate person: ${person}`);
      error.name = 'DuplicatePerson';
      throw error;
    }
    normalized.add(key);
    if (key === target) found = role;
  }
  return found;
}
