/** Starts everything in order: database, signer, door, runner, web server. */
import { access } from 'node:fs/promises';
import type { Server } from 'node:http';
import { fileURLToPath } from 'node:url';
import { postgresRunStore } from '#connectors/run-store/postgres/postgres-run-store.ts';
import { startModelDoor } from '#services/model-door/model-door.ts';
import { checkWorkers } from './check-workers.ts';
import { openDatabase } from './database.ts';
import { type Choices, makeFolders, makeParts } from './parts.ts';
import { startRunner } from './runner.ts';
import type { Settings } from './settings.ts';
import { webServer } from './web.ts';

export class StartFailed extends Error {
  override name = 'StartFailed';
}

export async function up(settings: Settings, choices: Choices = {}) {
  const closers: (() => unknown)[] = [];
  const stop = async () => {
    for (const close of closers.splice(0).reverse()) await close();
  };
  try {
    checkWorkers(settings.workers);
    await access(fileURLToPath(settings.repo.remoteUrl)).catch(() => {
      throw new StartFailed('There is no local remote yet: run pnpm factory remote first.');
    });
    await makeFolders(settings);
    const pool = await openDatabase(settings.database);
    closers.push(() => pool.end());
    const store = postgresRunStore({ pool, now: () => new Date() });
    const door = await startModelDoor({
      allowedHosts: settings.modelHosts,
      port: settings.doorPort,
      log: ({ host, port, allowed }) => allowed || console.error(`Refused: ${host}:${port}`),
    }).catch((error) => {
      throw portTaken(error, settings.doorPort);
    });
    closers.push(() => door.close());
    const parts = await makeParts(settings, store, door.port, choices);
    closers.push(startRunner(parts));
    const url = `http://localhost:${settings.port}`;
    const server = await webServer(parts, url);
    await listen(server, settings.port);
    closers.push(() => closeServer(server));
    return { url, stop };
  } catch (error) {
    await stop();
    if (error instanceof StartFailed) throw error;
    const why = (error instanceof Error ? error.message : String(error)).split('\n')[0];
    throw new StartFailed(`The factory could not start: ${why || 'is Postgres running?'}`);
  }
}

const portTaken = (error: NodeJS.ErrnoException, port: number) =>
  error.code === 'EADDRINUSE'
    ? new StartFailed(
        `Port ${port} is already in use: stop what holds it, then run pnpm factory up again.`,
      )
    : error;

function listen(server: Server, port: number): Promise<void> {
  return new Promise((done, failed) => {
    server.once('error', (error) => failed(portTaken(error, port)));
    server.listen(port, '127.0.0.1', done);
  });
}

function closeServer(server: Server): Promise<void> {
  return new Promise((done) => {
    server.close(() => done());
    server.closeAllConnections();
  });
}
