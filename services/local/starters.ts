/** Who may have a run going: active people whose role allows "start". */
import type { People } from '#contracts/ports/people.ts';
import { can } from '#features/access/access.ts';

export function startersFrom(people: Pick<People, 'list'>): () => Promise<string[]> {
  return async () => {
    const all = await people.list();
    return all.filter((p) => p.active && p.role && can(p.role, 'start')).map((p) => p.id);
  };
}
