/** The verdicts people gave on a pull request, as GitHub lists them. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { connect, PULLS } from '../fake-github.ts';

const page = (number: number) => `GET ${PULLS}/7/reviews?per_page=100&page=${number}`;
const given = (id: number, state: string, user: object | null = { id, login: `gh-${id}` }) => ({
  ...{ id: 1000 + id, user, state, commit_id: `c${id}`, body: 'text' },
});

test('verdicts come oldest first, without comments, drafts or deleted people', async (t) => {
  const answers = [
    given(1, 'APPROVED'),
    given(2, 'COMMENTED'),
    given(3, 'CHANGES_REQUESTED'),
    given(4, 'PENDING'),
    given(5, 'DISMISSED'),
    given(6, 'APPROVED', null),
  ];
  const { host } = await connect(t, { [page(1)]: [200, answers] });
  assert.deepEqual(await host.reviews(7), [
    { reviewerId: 1, reviewer: 'gh-1', verdict: 'approved', commit: 'c1' },
    { reviewerId: 3, reviewer: 'gh-3', verdict: 'changes-requested', commit: 'c3' },
    { reviewerId: 5, reviewer: 'gh-5', verdict: 'dismissed', commit: 'c5' },
  ]);
});

test('a full page means there may be more, and a later verdict is not missed', async (t) => {
  const full = Array.from({ length: 100 }, () => given(2, 'COMMENTED'));
  full[0] = given(1, 'APPROVED');
  const { host, asked } = await connect(t, {
    [page(1)]: [200, full],
    [page(2)]: [200, [given(1, 'CHANGES_REQUESTED')]],
  });
  const verdicts = (await host.reviews(7)).map((review) => review.verdict);
  assert.deepEqual([verdicts, asked.length], [['approved', 'changes-requested'], 2]);
});

test('no reviews is an empty list, and a refusal is an error', async (t) => {
  const { host } = await connect(t, { [page(1)]: [200, []] });
  assert.deepEqual(await host.reviews(7), []);
  await assert.rejects(host.reviews(8), /404/);
});
