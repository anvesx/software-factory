// Four API routes for managing people, all needing 'manage-users'.
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, NotAllowed } from '#contracts/api/http.ts';
import type { PeopleView } from '#contracts/api/people.ts';
import type { People } from '#contracts/ports/accounts/people.ts';
import { NoSuchPerson } from '#contracts/ports/accounts/people.ts';
import type { Sessions } from '#contracts/ports/accounts/sessions.ts';
import { validateChangeBody, validateInviteBody } from './read-body.ts';

export function peopleRoutes(deps: { people: People; sessions: Sessions }): ApiRoute[] {
  const { people, sessions } = deps;

  const list: ApiRoute = {
    method: 'GET',
    path: '/api/people',
    needs: 'manage-users',
    handle: async ({ me }) => {
      const users = await people.list();
      return { people: users.map((u) => ({ ...u, you: u.id === me.id })) } satisfies PeopleView;
    },
  };

  const invite: ApiRoute = {
    method: 'POST',
    path: '/api/people',
    needs: 'manage-users',
    handle: async ({ body, me }) => {
      const { email, role } = validateInviteBody(body);
      await people.invite(email, role, me.email);
      return { ok: true };
    },
  };

  const change: ApiRoute = {
    method: 'POST',
    path: '/api/people/:id',
    needs: 'manage-users',
    handle: async ({ params, body, me }) => {
      const { id } = params;
      if (!id) throw new BadRequest('Enter a person id.');
      const change = validateChangeBody(body);

      const current = await people.get(id);
      if (!current) throw new NoSuchPerson();

      if (current.id === me.id && current.role === 'admin') {
        if (('role' in change && change.role !== 'admin') || change.active === false) {
          throw new NotAllowed('You cannot change your own admin role or deactivate yourself.');
        }
      }

      const updated = await people.change(id, change, me.email);
      if (updated.active === false) await sessions.endAll(id);

      return { ok: true };
    },
  };

  const history: ApiRoute = {
    method: 'GET',
    path: '/api/people/:id/history',
    needs: 'manage-users',
    handle: async ({ params }) => {
      const { id } = params;
      if (!id) throw new BadRequest('Enter a person id.');
      const exists = await people.get(id);
      if (!exists) throw new NoSuchPerson();
      const oldestFirst = await people.history(id);
      return { events: oldestFirst.toReversed() };
    },
  };

  return [list, invite, change, history];
}
