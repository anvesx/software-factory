/** Starts everything in order: database, stores, doors, parts, runner, web server, watcher. */
import { postgresSpending } from '#connectors/spending/postgres/postgres-spending.ts';
import { git } from '#packages/git-room/git.ts';
import type { Choices } from '../env/choices.ts';
import { factoryEnv } from '../env/factory-env.ts';
import type { Settings } from '../env/settings.ts';
import { factorySpending } from '../factory-spending.ts';
import { startRunner } from '../runner.ts';
import { startDeps } from '../watching/start-deps.ts';
import { watchBoards } from '../watching/watch.ts';
import { checkWorkers } from '../workers/check-workers.ts';
import { openDoors } from '../worlds/doors.ts';
import { makeFolders, makeParts } from '../worlds/parts.ts';
import { openDatabase } from './database.ts';
import { startFailure } from './errors.ts';
import { closeServer, listen } from './listen.ts';
import { openStores } from './stores.ts';
import { webServer } from './web.ts';

type Closer = () => Promise<unknown>;

export async function up(settings: Settings, choices: Choices = {}) {
  const closers: Closer[] = [];
  const stop = () => closeNewestFirst(closers);
  try {
    const url = await startInOrder(settings, choices, closers);
    return { url, stop };
  } catch (error) {
    await stop();
    throw startFailure(error);
  }
}

/** Closes everything even when one fails, then reports the first failure. */
async function closeNewestFirst(closers: Closer[]): Promise<void> {
  const errors: unknown[] = [];
  for (const close of closers.splice(0).reverse()) {
    try {
      await close();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length > 0) throw errors[0];
}

/** Adds the way to close each thing as soon as it is open, so a failed start leaves nothing. */
async function startInOrder(settings: Settings, choices: Choices, closers: Closer[]) {
  checkWorkers(settings.workers);
  await makeFolders(settings);
  const pool = await openDatabase(settings.database);
  closers.push(() => pool.end());
  const stores = await openStores(pool, settings.dataDir);
  const accounts = await factoryEnv(settings.envFile);
  const { models, dailyLimitMicros } = accounts;
  const spending = factorySpending(
    stores.factory,
    postgresSpending({ pool, now: () => new Date(), dailyLimitMicros }),
  );
  const doors = await openDoors(settings, { models, spending }, choices);
  closers.push(doors.close);
  const parts = await makeParts({ settings, stores, accounts, doors, choices });
  const origin = accounts.publicOrigin ?? `http://localhost:${settings.port}`;
  closers.push(startRunner(parts, origin));
  const version = await git(['rev-parse', '--short', 'HEAD'], settings.sourceDir);
  const deps = startDeps(parts, version.trim());
  const server = webServer(parts, deps, origin);
  await listen(server, settings.port);
  closers.push(() => closeServer(server));
  closers.push(watchBoards(parts, deps));
  return origin;
}
