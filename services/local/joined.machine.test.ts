/** A person signs in with Google, connects Pulse and GitHub, and is assigned a card. The rest runs by itself. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { signInWithGoogle } from './google-sign-in.ts';
import {
  connectGitHub,
  connectPulse,
  createGitHubApp,
  firstLook,
  joinedFactory,
  OWNER,
  startedRun,
} from './joined-rig.ts';
import { up } from './up.ts';

test('an assigned card starts a run and reaches its plan', { timeout: 240_000 }, async (t) => {
  const { made, outside, choices } = await joinedFactory();
  let running = await up(made.settings, choices);
  t.after(async () => {
    await running.stop();
    await made.drop();
  });

  await createGitHubApp(await signInWithGoogle(running.url, 'admin@factory.local'));
  const owner = await signInWithGoogle(running.url, OWNER);
  await connectGitHub(owner);
  await connectPulse(owner);
  await firstLook(outside.pulse.looks);
  outside.pulse.assignToAna();
  const id = await startedRun(owner);

  await running.stop();
  running = await up(made.settings, choices);
  const run = await owner.until(id, (now) => now.planHash !== null && now.waitingFor !== null);

  assert.equal(run.waitingFor, 'plan-approval');
  assert.deepEqual(outside.unanswered, [], 'every outside call was one we know');
  assert.ok(outside.models.paths.length >= 3, 'each step asked Gemini');
  assert.ok(outside.models.paths.every((path) => path.includes('/projects/test-project/')));
});

test('a card assigned with nothing connected starts nothing', { timeout: 60_000 }, async (t) => {
  const { made, outside, choices } = await joinedFactory();
  const running = await up(made.settings, choices);
  t.after(async () => {
    await running.stop();
    await made.drop();
  });
  const owner = await signInWithGoogle(running.url, OWNER);
  outside.pulse.assignToAna();
  await sleep(11_000);
  assert.deepEqual(await owner.get('/api/runs'), []);
});
