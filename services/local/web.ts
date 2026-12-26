/** The web server: the console, the sign-in and every feature's routes. */
import { randomBytes } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { localPerson } from '#connectors/login/local-person/local-person.ts';
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import { allowedActions, roleOf } from '#features/access/access.ts';
import { controlRoutes } from '#features/controls/controls.ts';
import { decisionRoutes } from '#features/needs-you/routes.ts';
import { runRoutes } from '#features/runs/routes.ts';
import { git } from '#packages/git-room/git.ts';
import { apiServer } from '#services/api/server.ts';
import type { Parts } from './parts.ts';

/** The change is read from whichever run's build room holds it. */
function diffFrom(workDir: string) {
  return async ({ base, commit }: EvidenceMap['patch']): Promise<string> => {
    for (const run of await readdir(workDir)) {
      const dir = path.join(workDir, run, 'build', 'git');
      try {
        return await git(['--git-dir', dir, 'diff', base, commit, '--']);
      } catch {
        // This run's room does not hold the commit.
      }
    }
    return 'The change is no longer on this machine.';
  };
}

export async function webServer(parts: Parts, origin: string) {
  const { settings, store, tickets, signer, customerId, now } = parts;
  const { sourceDir, people, repo } = settings;
  const version = await git(['rev-parse', '--short', 'HEAD'], sourceDir);
  const worldFor = async () => ({
    tickets,
    repo: { name: repo.name },
  });
  const runs = runRoutes({
    store,
    worldFor,
    customerId,
    diffOf: diffFrom(parts.workDir),
    newId: () => randomBytes(6).toString('hex'),
    factoryVersion: version.trim(),
  });
  return apiServer({
    routes: [
      ...runs,
      ...decisionRoutes({ store, signer, customerId, now }),
      ...controlRoutes({ store, customerId }),
    ],
    login: localPerson({ people, callbackUrl: `${origin}/auth/callback` }),
    people: Object.fromEntries(people.map(({ email, role }) => [email, role])),
    roleOf,
    allowedActions,
    consoleDir: path.join(sourceDir, 'apps', 'console'),
    origin,
    newSecret: () => randomBytes(32).toString('base64url'),
    now,
  });
}
