/** The web server: the sign-in and every feature's routes. */

import { apiServer } from '#apps/server/api/server.ts';
import { googleLogin } from '#connectors/login/google/google.ts';
import { can } from '#features/access/access.ts';
import { accessRoutes } from '#features/access/routes.ts';
import { auditRoutes } from '#features/audit/routes.ts';
import { controlRoutes } from '#features/controls/controls.ts';
import { factoryRoutes } from '#features/factory/routes.ts';
import { decisionRoutes } from '#features/needs-you/routes.ts';
import { notificationRoutes } from '#features/notifications/routes.ts';
import { peopleRoutes } from '#features/people/routes.ts';
import { runRoutes } from '#features/runs/routes.ts';
import type { StartDeps } from '#features/runs/start/start.ts';
import { steerRoutes } from '#features/steer/routes.ts';
import { usageRoutes } from '#features/usage/routes.ts';
import { threadWiring } from '../threads/wiring.ts';
import { planRoutes } from '../workers/plan-talk.ts';
import { diffFrom } from '../worlds/diff.ts';
import type { Parts } from '../worlds/parts.ts';
import { personConnectionRoutes } from './connection-routes.ts';
import { newSecret } from './stores.ts';

export function webServer(parts: Parts, deps: StartDeps, origin: string) {
  const { stores, people, choices } = parts;
  const login = choices.login ?? googleFromSettings(parts, origin);
  return apiServer({
    routes: everyRoute(parts, deps, origin),
    login,
    people,
    sessions: stores.sessions,
    origin,
    newAttempt: () => ({
      state: newSecret(),
      nonce: newSecret(),
      verifier: newSecret(),
    }),
  });
}

function googleFromSettings({ accounts, choices, now }: Parts, origin: string) {
  return googleLogin({
    clientId: accounts.google.clientId,
    clientSecret: accounts.google.clientSecret,
    redirectUrl: `${origin}/auth/callback`,
    ...(accounts.google.domain && { allowedDomain: accounts.google.domain }),
    now,
    ...(choices.fetch && { fetch: choices.fetch }),
  });
}

function everyRoute(parts: Parts, deps: StartDeps, origin: string) {
  const { stores, store, people, customerId, now, workDir, accounts } = parts;
  return [
    ...runRoutes({ ...deps, diffOf: diffFrom(workDir), usage: stores.usage, now, allows: can }),
    ...decisionRoutes({ store, signer: parts.signer, customerId, now }),
    ...controlRoutes({ store, customerId }),
    ...factoryRoutes(stores.factory),
    ...steerRoutes({ store, customerId, newId: newSecret, now }),
    ...usageRoutes({
      usage: stores.usage,
      customerId,
      now,
      machineMicrosPerMonth: accounts.machineMicrosPerMonth,
    }),
    ...planRoutes(parts),
    ...peopleRoutes({ people, sessions: stores.sessions }),
    ...accessRoutes({ people }),
    ...auditRoutes({ audit: stores.audit, customerId }),
    ...personConnectionRoutes(parts, origin),
    ...threadWiring(parts),
    ...notificationRoutes(stores.notifications),
  ];
}
