/** Opens the two doors out of the sandbox: one to Gemini for the agents, one to npm for installs. */
import type { Spending } from '#contracts/ports/guards/spending.ts';
import { gcloudToken } from '#services/model-door/google-token/gcloud-token.ts';
import { startModelDoor } from '#services/model-door/model-door.ts';
import type { Choices } from '../env/choices.ts';
import type { FactoryEnv } from '../env/factory-env.ts';
import type { Settings } from '../env/settings.ts';
import { portTaken } from '../server/errors.ts';

export type Doors = { modelPort: number; registryPort: number; close(): Promise<void> };

export async function openDoors(
  settings: Settings,
  accounts: Pick<FactoryEnv, 'models'> & { spending: Spending },
  choices: Choices,
): Promise<Doors> {
  const model = await openModelDoor(settings, accounts, choices);
  try {
    const registry = await startModelDoor({
      allowedHosts: ['registry.npmjs.org'],
      port: 0,
      log: logRefused,
    });
    const close = async () => {
      await Promise.all([model.close(), registry.close()]);
    };
    return { modelPort: model.port, registryPort: registry.port, close };
  } catch (error) {
    await model.close();
    throw error;
  }
}

async function openModelDoor(
  { doorPort }: Settings,
  { models, spending }: Pick<FactoryEnv, 'models'> & { spending: Spending },
  choices: Choices,
) {
  try {
    return await startModelDoor({
      allowedHosts: [],
      port: doorPort,
      log: logRefused,
      google: {
        project: models.project,
        location: models.location,
        spending,
        token: choices.googleToken ?? gcloudToken({}),
        ...(choices.fetch && { fetch: choices.fetch }),
      },
    });
  } catch (error) {
    throw portTaken(error, doorPort);
  }
}

function logRefused({ host, port, allowed }: { host: string; port: number; allowed: boolean }) {
  if (!allowed) console.error(`Refused: ${host}:${port}`);
}
