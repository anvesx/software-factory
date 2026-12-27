/** Starts everything in order: database, stores, doors, parts, runner, web server, watcher. */

import { postgresSpending } from '#connectors/spending/postgres/postgres-spending.ts';
import { git } from '#packages/git-room/git.ts';
import { BadWorkers, checkWorkers } from './check-workers.ts';
import type { Choices } from './choices.ts';
import { openDatabase } from './database.ts';
import { openDoors } from './doors.ts';
import { StartFailed } from './errors.ts';
import { BadFactoryEnv, factoryEnv } from './factory-env.ts';
import { closeServer, listen } from './listen.ts';
import { makeFolders, makeParts } from './parts.ts';
import { startRunner } from './runner.ts';
import type { Settings } from './settings.ts';
import { startDeps } from './start-deps.ts';
import { openStores } from './stores.ts';
import { watchBoards } from './watch.ts';
import { webServer } from './web.ts';

export { StartFailed } from './errors.ts';

export async function up(settings: Settings, choices: Choices = {}) {
  const closers: (() => Promise<unknown>)[] = [];
  const stop = async () => {
    const errors: unknown[] = [];
    for (const close of closers.splice(0).reverse()) {
      try {
        await close();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) throw errors[0];
  };
  try {
    checkWorkers(settings.workers);
    await makeFolders(settings);
    const pool = await openDatabase(settings.database);
    closers.push(() => pool.end());
    const stores = await openStores(pool, settings.dataDir);
    const accounts = await factoryEnv(settings.envFile);
    const spending = postgresSpending({
      pool,
      now: () => new Date(),
      dailyLimitMicros: accounts.dailyLimitMicros,
    });
    const doors = await openDoors(settings, { models: accounts.models, spending }, choices);
    closers.push(doors.close);
    const parts = await makeParts({ settings, stores, accounts, doors, choices });
    const origin = `http://localhost:${settings.port}`;
    closers.push(startRunner(parts, origin));
    const version = await git(['rev-parse', '--short', 'HEAD'], settings.sourceDir);
    const deps = startDeps(parts, version.trim());
    const server = webServer(parts, deps, origin);
    await listen(server, settings.port);
    closers.push(() => closeServer(server));
    closers.push(watchBoards(parts, deps));
    return { url: origin, stop };
  } catch (error) {
    await stop();
    if (
      error instanceof StartFailed ||
      error instanceof BadFactoryEnv ||
      error instanceof BadWorkers
    ) {
      throw error;
    }
    const message = error instanceof Error ? error.message : String(error);
    const why = message.split('\n')[0];
    throw new StartFailed(`The factory could not start: ${why || 'is Postgres running?'}`);
  }
}
