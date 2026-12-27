// Four API routes for managing people, all needing 'manage-users'.
import type { ApiRoute } from '#contracts/api/http.ts';
import type { PeopleView } from '#contracts/api/people.ts';
import type { People } from '#contracts/ports/accounts/people.ts';
import type { Sessions } from '#contracts/ports/accounts/sessions.ts';
import { changeRoute } from './change-route.ts';
import { knownPerson, personIdIn } from './find-person.ts';
import { validateInviteBody } from './read-body.ts';

export function peopleRoutes(deps: { people: People; sessions: Sessions }): ApiRoute[] {
  const { people } = deps;
  return [listRoute(people), inviteRoute(people), changeRoute(deps), historyRoute(people)];
}

function listRoute(people: People): ApiRoute {
  return {
    method: 'GET',
    path: '/api/people',
    needs: 'manage-users',
    handle: async ({ me }) => {
      const users = await people.list();
      return { people: users.map((u) => ({ ...u, you: u.id === me.id })) } satisfies PeopleView;
    },
  };
}

function inviteRoute(people: People): ApiRoute {
  return {
    method: 'POST',
    path: '/api/people',
    needs: 'manage-users',
    handle: async ({ body, me }) => {
      const { email, role } = validateInviteBody(body);
      await people.invite(email, role, me.email);
      return { ok: true };
    },
  };
}

function historyRoute(people: People): ApiRoute {
  return {
    method: 'GET',
    path: '/api/people/:id/history',
    needs: 'manage-users',
    handle: async ({ params }) => {
      const id = personIdIn(params);
      await knownPerson(people, id);
      const oldestFirst = await people.history(id);
      return { events: oldestFirst.toReversed() };
    },
  };
}
