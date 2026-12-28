/** The access route: what each role may do, and how many active people hold it. Admins only. */

import { ACTIONS } from '#contracts/api/actions.ts';
import type { AccessView } from '#contracts/api/admin.ts';
import { ROLES } from '#contracts/api/console.ts';
import type { ApiRoute } from '#contracts/api/http.ts';
import type { People } from '#contracts/ports/accounts/people.ts';
import { allowedActions } from './access.ts';

export function accessRoutes(deps: { people: People }): ApiRoute[] {
  return [
    {
      method: 'GET',
      path: '/api/access',
      needs: 'manage-users',
      handle: async () => {
        const holders = (await deps.people.list()).filter((person) => person.active);
        const roles = ROLES.map((role) => ({
          role,
          may: allowedActions(role),
          members: holders.filter((person) => person.role === role).length,
        }));
        return { actions: [...ACTIONS], roles } satisfies AccessView;
      },
    },
  ];
}
