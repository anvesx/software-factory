/** Pulse save and drop routes. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { ConnectionBusy } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import type { PulseAccount } from '#contracts/ports/accounts/pulse-account.ts';
import type { Assignments } from '#contracts/ports/work/assignments.ts';
import { readString } from '../read-body.ts';
import { checkPulseUrl } from './check-url.ts';
import { fetchPulseNames } from './pulse-names.ts';

type Deps = {
  store: ConnectionStore;
  pulse: PulseAccount;
  assignments: Assignments;
  pulseUrls: string[];
  /** Remembers the cards already assigned on a newly chosen board. Never fails. */
  firstLook(userId: string): Promise<void>;
  hasLiveRuns(userId: string): Promise<boolean>;
};

export function writeRoutes(d: Deps): ApiRoute[] {
  return [
    {
      method: 'POST',
      path: '/api/connections/pulse',
      needs: 'connect',
      handle: async ({ me, body }) => {
        const url = checkPulseUrl(readString(body, 'url'), d.pulseUrls);
        const token = readString(body, 'token');
        const projectId = readString(body, 'projectId');
        const personId = readString(body, 'personId');
        const prev = (await d.store.of(me.id)).pulse;
        const same =
          prev?.url === url && prev?.projectId === projectId && prev?.personId === personId;
        if (!same && (await d.hasLiveRuns(me.id))) throw new ConnectionBusy();
        const { projectName, personName } = await fetchPulseNames(
          d.pulse,
          url,
          token,
          projectId,
          personId,
        );
        await d.store.savePulse(
          me.id,
          { url, projectId, projectName, personId, personName },
          token,
        );
        if (same) return;
        await d.assignments.forget(me.id);
        await d.firstLook(me.id);
      },
    },
    {
      method: 'POST',
      path: '/api/connections/pulse/drop',
      needs: 'connect',
      handle: async ({ me }) => {
        if (await d.hasLiveRuns(me.id)) throw new ConnectionBusy();
        await d.store.dropPulse(me.id);
        await d.assignments.forget(me.id);
      },
    },
  ];
}
