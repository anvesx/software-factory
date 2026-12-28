/** Whether a person has a run going, so that a connection in use is not changed under it. */
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import { isFinal } from '#contracts/run-states/states.ts';
import { repoName } from '#services/worlds/repos.ts';
import { usesLink } from '#services/worlds/run-place/links.ts';

type Deps = {
  store: Pick<RunStore, 'list'>;
  stores: { connections: Pick<ConnectionStore, 'of'> };
  customerId: string;
};

/** With `repo`, as `owner/name`, it looks only at runs on that repo. */
export function liveRunsOf({ store, stores, customerId }: Deps) {
  return async (userId: string, repo?: string): Promise<boolean> => {
    const runs = await store.list(customerId);
    const live = runs.filter((run) => run.ownerId === userId && !isFinal(run.state));
    if (repo === undefined) return live.length > 0;

    const { repos } = await stores.connections.of(userId);
    const link = repos.find((each) => repoName(each) === repo);
    return link !== undefined && live.some((run) => usesLink(run, link));
  };
}
