/** The routes that change a person's Pulse choice: save it or drop it. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { ConnectionBusy } from '#contracts/api/http.ts';
import type { SaveDeps } from './pulse-save.ts';
import { saveRoute } from './pulse-save.ts';

export function writeRoutes(d: SaveDeps): ApiRoute[] {
  return [saveRoute(d), dropRoute(d)];
}

function dropRoute(d: SaveDeps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/connections/pulse/drop',
    needs: 'connect',
    handle: async ({ me }) => {
      if (await d.hasLiveRuns(me.id)) throw new ConnectionBusy();
      await d.store.dropPulse(me.id);
      await d.assignments.forget(me.id);
    },
  };
}
