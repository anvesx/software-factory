/** Repository actions send one immutable repository id and preserve refused edits. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../../../accounts/api.ts';
import { settled } from '../../../fake-wire.ts';
import { connections, connectPage, GITHUB } from '../../shared/fixtures.ts';
import { repoRows } from './repo-row.ts';

test('saving a branch sends the branch and its repository id', async () => {
  const page = connectPage(connections({ repos: [GITHUB] }));
  page.boxes['github-branch-42'] = { value: ' release/v2 ' };
  page.press('cbranch', '42');
  await settled();
  assert.deepEqual(page.sent[0], {
    path: '/api/connections/github/branch',
    body: { repositoryId: 42, branch: 'release/v2' },
  });
});

test('a test result remembers which repository was tested', async () => {
  const page = connectPage(connections({ repos: [GITHUB] }));
  page.press('ctestrepo', '42');
  await settled();
  assert.deepEqual(page.sent, [
    { path: '/api/connections/github/test', body: { repositoryId: 42 } },
  ]);
  assert.deepEqual(page.state.tested.github, {
    repositoryId: 42,
    ok: false,
    note: 'Connect GitHub again.',
  });
});

test('removing one of two repos sends only its own id', async () => {
  const second = { ...GITHUB, repositoryId: 88, owner: 'other', repo: 'api' };
  const page = connectPage(connections({ repos: [GITHUB, second] }));
  page.press('cremove', '88');
  await settled();
  assert.deepEqual(page.sent[0], {
    path: '/api/connections/github/remove',
    body: { repositoryId: 88 },
  });
});

test('a refused branch keeps the typed branch and shows the sentence', async () => {
  const refusal = new Refusal(409, 'The branch does not exist.');
  const page = connectPage(connections({ repos: [GITHUB] }), refusal);
  page.boxes['github-branch-42'] = { value: 'still-typed' };
  page.press('cbranch', '42');
  await settled();
  assert.equal(page.boxes['github-branch-42']?.value, 'still-typed');
  assert.equal(page.toasts.join().replaceAll('\u2060', ''), 'The branch does not exist.');
  assert.equal(page.drawn.times, 0);
});

test('the panel is drawn last, so the next click on it is not lost', async () => {
  const page = connectPage(connections({ repos: [GITHUB] }));
  const drawnBeforeTheRest: number[] = [];
  page.wire.refresh = async () => void drawnBeforeTheRest.push(page.drawn.times);
  page.press('cremove', '42');
  await settled();
  assert.deepEqual(drawnBeforeTheRest, [0]);
  assert.equal(page.drawn.times, 1);
});

test('a typed branch is kept when the panel is drawn again', () => {
  assert.match(repoRows([GITHUB], null), /id="github-branch-42" data-keep="github-branch-42"/);
});
