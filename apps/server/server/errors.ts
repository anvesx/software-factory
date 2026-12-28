/** The errors that stop the factory from starting, each with a sentence a person can act on. */
import { BadFactoryEnv } from '../env/factory-env.ts';
import { BadWorkers } from '../workers/check-workers.ts';

export class StartFailed extends Error {
  override name = 'StartFailed';
}

/** Our own refusals already say what to do. Anything else is cut to its first line. */
export function startFailure(error: unknown): Error {
  const explained = [StartFailed, BadFactoryEnv, BadWorkers];
  if (error instanceof Error && explained.some((kind) => error instanceof kind)) return error;
  const message = error instanceof Error ? error.message : String(error);
  const why = message.split('\n')[0];
  return new StartFailed(`The factory could not start: ${why || 'is Postgres running?'}`);
}

export function portTaken(error: unknown, port: number): unknown {
  if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
    return new StartFailed(
      `Port ${port} is already in use: stop what holds it, then run pnpm factory up again.`,
    );
  }
  return error;
}
