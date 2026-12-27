/** Stops a start where one worker would grade its own work. */
import type { Settings } from '../env/settings.ts';

export class BadWorkers extends Error {
  override name = 'BadWorkers';
}

export function checkWorkers({ builders, visible, hidden, reviewers }: Settings['workers']): void {
  if (builders.length === 0) throw new BadWorkers('There is no builder.');

  // A builder that wrote a test set has seen it, and would grade its own work.
  for (const [writer, set] of [
    [visible, 'visible'],
    [hidden, 'hidden'],
  ] as const) {
    if (builders.includes(writer)) {
      throw new BadWorkers(`${writer} is a builder and also writes the ${set} tests.`);
    }
  }

  if (visible === hidden) throw new BadWorkers(`${visible} may not write both test sets.`);

  // Every builder must have at least one reviewer who is not itself.
  for (const builder of builders) {
    const otherReviewers = reviewers.filter((r) => r !== builder);
    if (otherReviewers.length === 0) {
      throw new BadWorkers(`${builder} has nobody else to review its work.`);
    }
  }
}
