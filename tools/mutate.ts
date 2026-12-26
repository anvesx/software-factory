/** Proves that tests notice broken code: it breaks files in small ways and runs their tests.
 * Usage: node tools/mutate.ts [--at-least 80] [--min-seconds 10] <file...> */
import { realpathSync } from 'node:fs';
import { breaksIn } from './mutate/breaks.ts';
import { cleanUpOnExit } from './mutate/clean-up.ts';
import { CannotRun, readOptions } from './mutate/options.ts';
import { report } from './mutate/report.ts';
import { runBreaks } from './mutate/run-breaks.ts';
import { runUnbroken } from './mutate/run-unbroken.ts';

async function main(): Promise<number> {
  const root = realpathSync(process.cwd());
  const options = readOptions(process.argv.slice(2));
  const breaks = breaksIn(root, options.files);
  const limits = await runUnbroken(root, options.files, options.minSeconds);
  const results = await runBreaks(root, breaks, limits);
  return report(results, options.atLeast);
}

cleanUpOnExit();
try {
  process.exitCode = await main();
} catch (error) {
  if (!(error instanceof CannotRun)) throw error;
  console.log(error.message);
  process.exitCode = 2;
}
