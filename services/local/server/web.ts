/** The web server: the console, the sign-in and every feature's routes. */
import path from 'node:path';
import { googleLogin } from '#connectors/login/google/google.ts';
import { pulseAccount } from '#connectors/pulse-account/pulse/pulse-account.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import { isFinal } from '#contracts/run-states/states.ts';
import { connectionRoutes } from '#features/connections/routes.ts';
import { controlRoutes } from '#features/controls/controls.ts';
import { decisionRoutes } from '#features/needs-you/routes.ts';
import { peopleRoutes } from '#features/people/routes.ts';
import { runRoutes } from '#features/runs/routes.ts';
import { steerRoutes } from '#features/steer/routes.ts';
import { apiServer } from '#services/api/server.ts';
import { firstLook } from '../watching/first-look.ts';
import type { StartDeps } from '../watching/start-deps.ts';
import { planRoutes } from '../workers/plan-talk.ts';
import { diffFrom } from '../worlds/diff.ts';
import type { Parts } from '../worlds/parts.ts';
import { newSecret } from './stores.ts';

export function webServer(parts: Parts, deps: StartDeps, origin: string) {
  const { settings, stores, store, people, accounts, choices, customerId, now, workDir } = parts;
  const hasLiveRuns = async (userId: string) =>
    (await store.list(customerId)).some((r) => r.ownerId === userId && !isFinal(r.state));
  const login =
    choices.login ??
    googleLogin({
      clientId: accounts.google.clientId,
      clientSecret: accounts.google.clientSecret,
      redirectUrl: `${origin}/auth/callback`,
      ...(accounts.google.domain && { allowedDomain: accounts.google.domain }),
      now,
      ...(choices.fetch && { fetch: choices.fetch }),
    });
  return apiServer({
    routes: [
      ...runRoutes({ ...deps, diffOf: diffFrom(workDir) }),
      ...decisionRoutes({ store, signer: parts.signer, customerId, now }),
      ...controlRoutes({ store, customerId }),
      ...steerRoutes({ store, customerId, newId: newSecret, now }),
      ...planRoutes(parts),
      ...peopleRoutes({ people, sessions: stores.sessions }),
      ...connectionRoutes({
        store: stores.connections,
        vault: stores.vault,
        pulse: pulseAccount({ ...(choices.fetch && { fetch: choices.fetch }) }),
        github: parts.gitHub,
        assignments: stores.assignments,
        pulseUrls: accounts.pulseUrls,
        origin,
        organization: accounts.gitHubOrg ?? null,
        firstLook: firstLook({
          personOf: async (userId) => {
            const { pulse } = await stores.connections.of(userId);
            if (!pulse) throw new NotConnected('Pulse');
            return pulse.personId;
          },
          boardOf: parts.worlds.tickets,
          sync: stores.assignments.sync,
          log: console.error,
        }),
        hasLiveRuns,
        now,
        newSecret,
      }),
    ],
    login,
    people,
    sessions: stores.sessions,
    consoleDir: path.join(settings.sourceDir, 'apps', 'console'),
    origin,
    newAttempt: () => ({
      state: newSecret(),
      nonce: newSecret(),
      verifier: newSecret(),
    }),
  });
}
