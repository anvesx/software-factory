/** `pnpm factory up` starts everything. */
import type { Settings } from './env/settings.ts';
import { settings } from './env/settings.ts';
import { up } from './server/up.ts';

export async function command(argv: string[], chosen: Settings): Promise<void> {
  try {
    if (argv[0] !== 'up') throw new Error('Use: pnpm factory up.');
    const running = await up(chosen);
    console.log(`The factory is running at ${running.url}`);
    stopOnSignal(running.stop);
  } catch (error) {
    report(error);
  }
}

function stopOnSignal(stop: () => Promise<void>): void {
  const stopAndExit = () => {
    console.log('Stopping.');
    // A failed stop is reported, so the exit code tells the caller that something was left open.
    void stop()
      .catch(report)
      .finally(() => process.exit());
  };
  process.once('SIGINT', stopAndExit).once('SIGTERM', stopAndExit);
}

function report(error: unknown): void {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}

if (import.meta.main) {
  try {
    await command(process.argv.slice(2), settings());
  } catch (error) {
    report(error);
  }
}
