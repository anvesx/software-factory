/** A start with two connected repos, and a card that says what the test wants. */
import assert from 'node:assert/strict';
import { BadRequest } from '#contracts/api/http.ts';
import type { Target } from '#contracts/ports/work/ticket-source.ts';
import { sampleTicket } from '#packages/test-kit/samples.ts';
import type { Place, StartWorld } from '../place.ts';
import { setup, sourceOf, worldOf } from '../setup.ts';
import { startAssigned } from '../start.ts';

export const SHOP: Place = { repo: 'acme/shop', repositoryId: 1, parentBranch: 'main' };
export const TILL: Place = { repo: 'acme/Till', repositoryId: 2, parentBranch: 'release' };

export async function refusal(target: Partial<Target>, changes: Partial<StartWorld> = {}) {
  const { place, app } = start(target, changes);
  const error = await place.then(
    () => assert.fail('a run started'),
    (thrown: unknown) => thrown,
  );
  assert.ok(error instanceof BadRequest);
  assert.deepEqual(await app.store.list('devx'), []);
  return error.message;
}

/** `place` is what the run kept: its repo, the repo's number and the parent branch. */
export function start(target: Partial<Target>, changes: Partial<StartWorld> = {}) {
  const card = sampleTicket({ target: { repository: null, branch: null, ...target } });
  const world = { ...worldOf(sourceOf([card]), [SHOP, TILL]), ...changes };
  const app = setup([], async () => world);
  const owner = { id: 'user-1', email: 'ana@example.com' };
  const made = startAssigned(app.deps, { owner, ticketId: card.id });
  const place = made.then(async (id) => {
    const run = await app.store.get(id);
    return [run?.repo, run?.repositoryId, run?.parentBranch];
  });
  return { place, app };
}
