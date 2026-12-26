/** Stops a start where one worker would grade its own work. */
import type { Settings } from './settings.ts';

export class BadWorkers extends Error {
  override name = 'BadWorkers';
}

export function checkWorkers({ builders, visible, hidden, reviewers }: Settings['workers']): void {
  if (builders.length === 0) throw new BadWorkers('There is no builder.');
  if (visible === hidden) {
    throw new BadWorkers(`${visible} writes both the visible and the hidden tests.`);
  }
  // A builder that wrote a test set has seen it, and would grade its own work.
  for (const [writer, set] of [
    [visible, 'visible'],
    [hidden, 'hidden'],
  ] as const) {
    if (builders.includes(writer)) {
      throw new BadWorkers(`${writer} is a builder and also writes the ${set} tests.`);
    }
  }
  // With only one, a reviewer could be asked to review its own patch.
  if (new Set(reviewers).size < 2) {
    throw new BadWorkers('At least two different reviewers are needed.');
  }
}
