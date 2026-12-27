/** An approval that does not count gets one comment that says why. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rig } from './rig.ts';
import { HEAD, review } from './rig-people.ts';

const cases = {
  'the person who asked': { by: review(2), why: /You asked for this work\./ },
  'a role below owner': { by: review(3), why: /owner role/ },
  'a person who was switched off': { by: review(4), why: /owner role/ },
  'an unknown account': { by: review(99), why: /sign in.*connect GitHub/i },
  'an older commit': { by: review(1, { commit: 'old9999' }), why: /abc1234\b.*approve again/i },
};

for (const [name, { by, why }] of Object.entries(cases)) {
  test(`${name}: told once, also after a restart, and the run keeps waiting`, async () => {
    const it = await rig();
    it.github.reviews = [by];
    await it.later();
    await it.later();
    it.clock.now += 10_000;
    await it.again().tick();
    assert.equal(it.comments.length, 1);
    assert.match(it.comments[0] ?? '', why);
    assert.ok(it.comments[0]?.startsWith('7: '));
    assert.ok(it.comments[0]?.includes(by.reviewer));
    assert.ok(!it.comments[0]?.includes('@'), 'nobody is notified by name, no email is shown');
    assert.equal(await it.waits(), true);
    assert.equal(await it.evidence.latest('merge-approval'), null);
    assert.equal((await it.evidence.all('approval-refused')).length, 1);
  });
}

test('a branch with commits nobody checked is refused, even for its newest commit', async () => {
  const it = await rig();
  it.pull.headCommit = 'new5555';
  it.github.reviews = [review(1), review(5, { commit: 'new5555' })];
  await it.later();
  assert.equal(await it.waits(), true);
  assert.equal(it.comments.length, 2);
  for (const comment of it.comments) assert.match(comment, /did not check/);
});

test('approving the checked commit after an older one counts', async () => {
  const it = await rig();
  it.github.reviews = [review(1, { commit: 'old9999' })];
  await it.later();
  it.github.reviews.push(review(1, { commit: HEAD }));
  await it.later();
  assert.deepEqual([await it.waits(), it.comments.length], [false, 1]);
});

test('a comment GitHub did not take is tried again', async () => {
  const it = await rig();
  it.github.reviews = [review(2)];
  it.github.muted = true;
  await it.later();
  assert.deepEqual([it.comments.length, it.logged.length], [0, 1]);
  it.github.muted = false;
  await it.later(60_000);
  assert.equal(it.comments.length, 1);
});
