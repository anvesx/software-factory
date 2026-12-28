/** The branch work starts from. GitHub must confirm it before it is saved. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequest, ConnectionBusy } from '#contracts/api/http.ts';
import { setup } from '../../test-rig/fixtures.ts';
import { APP, link } from '../../test-rig/test-services.ts';

function connected() {
  const rig = setup();
  rig.saved.app = APP;
  rig.saved.repos.set('ann', [link(1, 11, 'good')]);
  const change = (branch: unknown) =>
    rig.call('POST /github/branch', { body: { repositoryId: 11, branch } });
  const branch = () => rig.saved.repos.get('ann')?.[0]?.parentBranch;
  return { ...rig, change, branch };
}

test('a branch that exists on GitHub is saved', async () => {
  const { change, branch, calls } = connected();
  await change('dev');
  assert.equal(branch(), 'dev');
  assert.deepEqual(calls, [['branchExists', 'good', 'dev']]);
});

test('a branch GitHub does not have is refused in a sentence, and the old one stays', async () => {
  const { change, branch } = connected();
  await assert.rejects(change('no-such-branch'), (error: Error) => {
    assert.ok(error instanceof BadRequest);
    assert.match(error.message, /no-such-branch.*org1\/good/);
    return true;
  });
  assert.equal(branch(), 'main');
});

test('a text that is not a branch name is refused before GitHub is asked', async () => {
  const { change, branch, calls } = connected();
  for (const bad of ['../x', '-f', '', 'a b', 7, null, undefined])
    await assert.rejects(change(bad), BadRequest);
  assert.deepEqual([calls, branch()], [[], 'main']);
});

test('the branch stays while a run uses this repo', async () => {
  const { change, branch, live } = connected();
  live.add('ann org1/good');
  await assert.rejects(change('dev'), ConnectionBusy);
  assert.equal(branch(), 'main');
  live.clear();
  live.add('ann').add('ann org3/other');
  await change('dev');
  assert.equal(branch(), 'dev');
});

test('when GitHub cannot be reached the old branch stays', async () => {
  const { change, branch, broken } = connected();
  broken.with = new Error('no network');
  await assert.rejects(change('dev'));
  assert.equal(branch(), 'main');
});
