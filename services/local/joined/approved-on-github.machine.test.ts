/** An owner presses Approve on GitHub, and the whole factory merges. Only the outside is fake. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import type { RunDetail } from '#contracts/api/console.ts';
import { up } from '../server/up.ts';
import { ACCOUNTS } from '../stand-ins/github.ts';
import { signInWithGoogle } from '../test-rig/google-sign-in.ts';
import {
  connectGitHub,
  connectPulse,
  createGitHubApp,
  firstLook,
  joinedFactory,
  OWNER,
  signInToGitHub,
  startedRun,
} from '../test-rig/joined-rig.ts';
import { fakeAgent } from '../workers/fake-agent.ts';

test('an approval on GitHub merges, but not the requester’s', { timeout: 300_000 }, async (t) => {
  const { made, outside, choices } = await joinedFactory();
  const agent = fakeAgent();
  const running = await up(made.settings, { ...choices, agent: () => agent });
  t.after(async () => {
    await running.stop();
    await made.drop();
  });

  const second = await signInWithGoogle(running.url, 'admin@factory.local');
  await createGitHubApp(second);
  await signInToGitHub(second, 'second-person');
  const requester = await signInWithGoogle(running.url, OWNER);
  await connectGitHub(requester);
  await connectPulse(requester);
  await firstLook(outside.pulse.looks);
  outside.pulse.assignToAna();
  const id = await startedRun(requester);

  const planned = await requester.until(id, (run) => run.waitingFor === 'plan-approval');
  const approved = await requester.post(`/api/runs/${id}/approve-plan`, {
    value: planned.planHash,
  });
  assert.equal(approved.status, 200, JSON.stringify(approved.body));
  await requester.until(id, (run) => run.waitingFor === 'merge-approval');

  outside.gitHub.approve(person('signed-in'));
  const refusal = await commentAbout(outside.gitHub.comments, 'does not count');
  assert.match(refusal, /ana/);
  const still = (await requester.get(`/api/runs/${id}`)) as RunDetail;
  assert.equal(still.waitingFor, 'merge-approval');

  outside.gitHub.approve(person('second-person'));
  await requester.until(id, (run) => run.state === 'closed');
  assert.match(await made.onMain('greet.mjs'), /wave/);
  assert.deepEqual(outside.unanswered, [], 'every outside call was one we know');
});

function person(code: string) {
  const account = ACCOUNTS[code];
  assert.ok(account);
  return account;
}

/** The factory reads reviews every 10 seconds, so the comment takes a moment. */
async function commentAbout(comments: string[], words: string): Promise<string> {
  for (let i = 0; i < 60; i++) {
    const found = comments.find((comment) => comment.includes(words));
    if (found) return found;
    await sleep(500);
  }
  return assert.fail('the factory never commented');
}
