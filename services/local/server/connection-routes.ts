/** The routes where a person connects their own Pulse board and GitHub repository. */
import { pulseAccount } from '#connectors/pulse-account/pulse/pulse-account.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { isFinal } from '#contracts/run-states/states.ts';
import { connectionRoutes } from '#features/connections/routes.ts';
import { firstLook } from '../watching/first-look.ts';
import type { Parts } from '../worlds/parts.ts';
import { newSecret } from './stores.ts';

export function personConnectionRoutes(parts: Parts, origin: string) {
  const { stores, store, accounts, choices, customerId, now } = parts;
  const hasLiveRuns = async (userId: string) =>
    (await store.list(customerId)).some((r) => r.ownerId === userId && !isFinal(r.state));
  return connectionRoutes({
    store: stores.connections,
    vault: stores.vault,
    pulse: pulseAccount({ ...(choices.fetch && { fetch: choices.fetch }) }),
    github: parts.gitHub,
    assignments: stores.assignments,
    pulseUrls: accounts.pulseUrls,
    origin,
    organization: accounts.gitHubOrg ?? null,
    firstLook: firstLookAtBoard(parts),
    hasLiveRuns,
    now,
    newSecret,
  });
}

function firstLookAtBoard({ stores, worlds }: Parts) {
  return firstLook({
    personOf: async (userId) => {
      const { pulse } = await stores.connections.of(userId);
      if (!pulse) throw new NotConnected('Pulse');
      return pulse.personId;
    },
    boardOf: worlds.tickets,
    sync: stores.assignments.sync,
    log: console.error,
  });
}
