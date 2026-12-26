/** Prints which breaks no test noticed, and decides the exit code. */
import type { Result } from './run-breaks.ts';

/** Gives 0 when enough breaks were noticed, else 1. */
export function report(results: Result[], atLeast: number): number {
  const missed = results.filter((result) => !result.noticed);
  for (const { broken } of missed) {
    const { line, before, after } = broken.place;
    console.log(`${broken.file}:${line}  ${before} => ${after}`);
  }
  const noticed = results.length - missed.length;
  const share = (noticed / results.length) * 100;
  console.log(`${noticed} noticed, ${missed.length} not noticed, ${results.length} in total`);
  // Rounded down, so 79.6 is never shown as the wanted 80.
  console.log(`${Math.floor(share)}%`);
  return share >= atLeast ? 0 : 1;
}
