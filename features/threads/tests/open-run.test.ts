/** Who may open a thread on a run: the person who started it, and anyone who can approve a plan. */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Role } from '#contracts/api/console.ts';
import { ownRun } from '../routes-shared.ts';
import type { ThreadsDeps } from '../routes-types.ts';

const run = { id: 'r', customerId: 'c', ownerId: 'starter' };
const deps = {
  customerId: 'c',
  allows: (role: Role, action: string) =>
    action === 'approve-plan' && ['approver', 'owner', 'admin'].includes(role),
  store: { get: async (id: string) => (id === run.id ? run : null) },
} as unknown as ThreadsDeps;

test('the starter and every approver may open the run', async () => {
  assert.equal(await open('starter', 'requester'), run);
  for (const role of ['approver', 'owner', 'admin'] as const)
    assert.equal(await open('someone', role), run);
});

test('a viewer or requester who did not start it is told it does not exist', async () => {
  for (const role of ['viewer', 'requester'] as const)
    await assert.rejects(open('someone', role), /no such run/);
});

test('a run of another customer does not exist, whatever the role', async () => {
  const other = { ...deps, customerId: 'elsewhere' };

  await assert.rejects(
    ownRun(other, { id: 'starter', role: 'admin' } as never, 'r'),
    /no such run/,
  );
});

function open(id: string, role: Role) {
  return ownRun(deps, { id, email: 'x@y.test', name: 'X', role }, run.id);
}
