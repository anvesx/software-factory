/** `pnpm factory up` starts everything. `pnpm factory remote` makes the local bare remote. */
import { makeLocalRemote } from './remote.ts';
import { type Settings, settings } from './settings.ts';
import { up } from './up.ts';

export async function command(argv: string[], chosen: Settings): Promise<void> {
  try {
    if (argv[0] === 'remote') return console.log(await makeLocalRemote(chosen));
    if (argv[0] !== 'up') throw new Error('Use: pnpm factory up, or pnpm factory remote.');
    const running = await up(chosen);
    console.log(`The factory is running at ${running.url}`);
    const stop = () => {
      console.log('Stopping.');
      // A step still running after the wait must not keep the program open.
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
    // `command` reports its own failures, so this is a setting that could not be read.
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
