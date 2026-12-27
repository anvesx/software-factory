/** `pnpm factory up` starts everything. */
import type { Settings } from './env/settings.ts';
import { settings } from './env/settings.ts';
import { up } from './server/up.ts';

export async function command(argv: string[], chosen: Settings): Promise<void> {
  try {
    if (argv[0] !== 'up') throw new Error('Use: pnpm factory up.');
    const running = await up(chosen);
    console.log(`The factory is running at ${running.url}`);
    const stop = () => {
      console.log('Stopping.');
      void running.stop().finally(() => process.exit(0));
    };
    process.once('SIGINT', stop).once('SIGTERM', stop);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  try {
    await command(process.argv.slice(2), settings());
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
