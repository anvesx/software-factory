/** Saves the Pulse board and person someone picked, after Pulse has confirmed both. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { ConnectionBusy } from '#contracts/api/http.ts';
import type { ConnectionStore, PulseLink } from '#contracts/ports/accounts/connections.ts';
import type { PulseAccount } from '#contracts/ports/accounts/pulse-account.ts';
import type { Assignments } from '#contracts/ports/work/assignments.ts';
import { readString } from '../read-body.ts';
import { checkPulseUrl } from './check-url.ts';
import { fetchPulseNames } from './pulse-names.ts';

export type SaveDeps = {
  store: ConnectionStore;
  pulse: PulseAccount;
  assignments: Assignments;
  pulseUrls: string[];
  /** Remembers the cards already assigned on a newly chosen board. Never fails. */
  firstLook(userId: string): Promise<void>;
  hasLiveRuns(userId: string): Promise<boolean>;
};

type Board = Pick<PulseLink, 'url' | 'projectId' | 'personId'>;

export function saveRoute(d: SaveDeps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/connections/pulse',
    needs: 'connect',
    handle: async ({ me, body }) => {
      const { token, ...board } = pickedIn(body, d.pulseUrls);
      const { url, projectId, personId } = board;
      const { projectName, personName } = await fetchPulseNames(d.pulse, { url, token }, board);
      const link = { url, projectId, projectName, personId, personName };
      // Asked after the slow calls to Pulse, because a run can start while they are open.
      const same = sameBoard((await d.store.of(me.id)).pulse, board);
      if (!same && (await d.hasLiveRuns(me.id))) throw new ConnectionBusy();
      await d.store.savePulse(me.id, link, token);
      if (same) return;
      await d.assignments.forget(me.id);
      await d.firstLook(me.id);
    },
  };
}

function pickedIn(body: unknown, pulseUrls: string[]): Board & { token: string } {
  return {
    url: checkPulseUrl(readString(body, 'url'), pulseUrls),
    token: readString(body, 'token'),
    projectId: readString(body, 'projectId'),
    personId: readString(body, 'personId'),
  };
}

function sameBoard(saved: PulseLink | null, { url, projectId, personId }: Board): boolean {
  return saved?.url === url && saved?.projectId === projectId && saved?.personId === personId;
}
