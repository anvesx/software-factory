/** Who may have a run going: active people whose role allows "start". */
import type { ConnectionStore, FullConnection } from '#contracts/ports/accounts/connections.ts';
import type { People } from '#contracts/ports/accounts/people.ts';
import { can } from '#features/access/access.ts';

export function startersFrom(people: Pick<People, 'list'>): () => Promise<string[]> {
  return async () => {
    const all = await people.list();
    return all.filter((p) => p.active && p.role && can(p.role, 'start')).map((p) => p.id);
  };
}

/** Boards whose person may start runs, so an assigned card never starts one for a viewer. */
export function boardsToWatch(
  people: Pick<People, 'list'>,
  connections: Pick<ConnectionStore, 'complete'>,
): () => Promise<FullConnection[]> {
  const starters = startersFrom(people);
  return async () => {
    const [allowed, complete] = await Promise.all([starters(), connections.complete()]);
    return complete.filter(({ userId }) => allowed.includes(userId));
  };
}
