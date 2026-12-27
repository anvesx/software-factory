/** The route that changes a person's role, or turns their account on or off. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { NotAllowed } from '#contracts/api/http.ts';
import type { People, User } from '#contracts/ports/accounts/people.ts';
import type { Sessions } from '#contracts/ports/accounts/sessions.ts';
import { knownPerson, personIdIn } from './find-person.ts';
import { validateChangeBody } from './read-body.ts';

type Change = ReturnType<typeof validateChangeBody>;

export function changeRoute({
  people,
  sessions,
}: {
  people: People;
  sessions: Sessions;
}): ApiRoute {
  return {
    method: 'POST',
    path: '/api/people/:id',
    needs: 'manage-users',
    handle: async ({ params, body, me }) => {
      const id = personIdIn(params);
      const change = validateChangeBody(body);
      refuseSelfLockout(await knownPerson(people, id), me.id, change);
      const updated = await people.change(id, change, me.email);
      if (updated.active === false) await sessions.endAll(id);
      return { ok: true };
    },
  };
}

function refuseSelfLockout(current: User, myId: string, change: Change): void {
  if (current.id !== myId || current.role !== 'admin') return;
  const demotes = 'role' in change && change.role !== 'admin';
  if (demotes || change.active === false) {
    throw new NotAllowed('You cannot change your own admin role or deactivate yourself.');
  }
}
