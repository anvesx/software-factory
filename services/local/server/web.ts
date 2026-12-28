/** The web server: the console, the sign-in and every feature's routes. */
import path from 'node:path';
import { googleLogin } from '#connectors/login/google/google.ts';
import { controlRoutes } from '#features/controls/controls.ts';
import { decisionRoutes } from '#features/needs-you/routes.ts';
import { peopleRoutes } from '#features/people/routes.ts';
import { runRoutes } from '#features/runs/routes.ts';
import type { StartDeps } from '#features/runs/start/start.ts';
import { steerRoutes } from '#features/steer/routes.ts';
import { usageRoutes } from '#features/usage/routes.ts';
import { apiServer } from '#services/api/server.ts';
import { planRoutes } from '../workers/plan-talk.ts';
import { diffFrom } from '../worlds/diff.ts';
import type { Parts } from '../worlds/parts.ts';
import { personConnectionRoutes } from './connection-routes.ts';
import { newSecret } from './stores.ts';

export function webServer(parts: Parts, deps: StartDeps, origin: string) {
  const { settings, stores, people, choices } = parts;
  const login = choices.login ?? googleFromSettings(parts, origin);
  return apiServer({
    routes: everyRoute(parts, deps, origin),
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
    ...runRoutes({ ...deps, diffOf: diffFrom(workDir) }),
    ...decisionRoutes({ store, signer: parts.signer, customerId, now }),
    ...controlRoutes({ store, customerId }),
    ...steerRoutes({ store, customerId, newId: newSecret, now }),
    ...usageRoutes({
      usage: stores.usage,
      customerId,
      now,
      machineMicrosPerMonth: accounts.machineMicrosPerMonth,
    }),
    ...planRoutes(parts),
    ...peopleRoutes({ people, sessions: stores.sessions }),
    ...personConnectionRoutes(parts, origin),
  ];
}
