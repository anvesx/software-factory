/** A whole factory with one run that a person took as far as the merge approval. */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { up } from '../server/up.ts';
import { fakeAgent } from '../workers/fake-agent.ts';
import { signInWithGoogle } from './google-sign-in.ts';
import {
  connectGitHub,
  connectPulse,
  createGitHubApp,
  firstLook,
  joinedFactory,
  OWNER,
  signInToGitHub,
  startedRun,
} from './joined-rig.ts';
import type { Person } from './test-person.ts';

type Joined = Awaited<ReturnType<typeof joinedFactory>>;

/** `prepare` changes the card or the repo before the card is assigned. */
export async function mergeReady(t: TestContext, prepare?: (joined: Joined) => Promise<void>) {
  const joined = await joinedFactory();
  const { made, outside, choices } = joined;
  const agent = fakeAgent();
  const running = await up(made.settings, { ...choices, agent: () => agent });
  t.after(async () => {
    await running.stop();
    await made.drop();
  });

  const requester = await connectedPeople(running.url);
  await prepare?.(joined);
  await firstLook(outside.pulse.looks);
  outside.pulse.assignToAna();
  const id = await startedRun(requester);
  await approvePlan(requester, id);
  await requester.until(id, (run) => run.waitingFor === 'merge-approval');
  return { made, outside, requester, id };
}

/** The second person only signs in to GitHub, so their approval there can count. */
async function connectedPeople(url: string): Promise<Person> {
  const second = await signInWithGoogle(url, 'admin@factory.local');
  await createGitHubApp(second);
  await signInToGitHub(second, 'second-person');
  const requester = await signInWithGoogle(url, OWNER);
  await connectGitHub(requester);
  await connectPulse(requester);
  return requester;
}

async function approvePlan(requester: Person, id: string): Promise<void> {
  const planned = await requester.until(id, (run) => run.waitingFor === 'plan-approval');
  const value = planned.planHash;
  const approved = await requester.post(`/api/runs/${id}/approve-plan`, { value });
  assert.equal(approved.status, 200, JSON.stringify(approved.body));
}
