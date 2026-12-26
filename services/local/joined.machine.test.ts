/** A person signs in with Google, connects Pulse and GitHub, and is assigned a card. The rest runs by itself. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { TOKEN } from '#connectors/ticket-source/pulse/fake-pulse.ts';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import type { Choices } from './choices.ts';
import { GEMINI_TOKEN } from './stand-ins/gemini.ts';
import { INSTALLATION, REPO } from './stand-ins/github.ts';
import { continueAs } from './stand-ins/google.ts';
import { internet } from './stand-ins/internet.ts';
import { PROJECT } from './stand-ins/pulse.ts';
import { testFactory } from './test-factory.ts';
import { personWith } from './test-person.ts';
import { up } from './up.ts';

type Person = ReturnType<typeof personWith>;
const OWNER = 'owner@factory.local';
const PULSE = 'https://pulse.test';

async function signInWithGoogle(origin: string, email: string): Promise<Person> {
  const start = await fetch(`${origin}/auth/start`, { redirect: 'manual' });
  const googlePage = new URL(String(start.headers.get('location')));
  assert.equal(googlePage.host, 'accounts.google.com');
  const cookie = start.headers.getSetCookie()[0]?.split(';')[0] ?? '';
  const back = continueAs(email, googlePage);
  const reply = await fetch(back, { redirect: 'manual', headers: { cookie } });
  const session = reply.headers.getSetCookie().find((one) => one.startsWith('factory_session='));
  assert.ok(session, `no session: ${reply.status} ${await reply.text()}`);
  return personWith(origin, session.split(';')[0] ?? '');
}

async function createGitHubApp(admin: Person) {
  const form = await admin.get('/api/connections/github/app-form');
  const state = encodeURIComponent(new URL(form.action).searchParams.get('state') ?? '');
  await admin.sentTo(`/api/connections/github/created?code=made&state=${state}`);
}

async function connectGitHub(owner: Person) {
  const gitHubPage = await owner.sentTo('/api/connections/github/start');
  const state = encodeURIComponent(gitHubPage.searchParams.get('state') ?? '');
  await owner.sentTo(`/api/connections/github/callback?code=signed-in&state=${state}`);
  const { repos } = await owner.get('/api/connections/github/repos');
  assert.equal(repos.length, 1);
  const picked = { installationId: INSTALLATION, repositoryId: REPO.id };
  const saved = await owner.post('/api/connections/github', picked);
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
}

async function connectPulse(owner: Person) {
  const token = { url: PULSE, token: TOKEN };
  const projects = await owner.post('/api/connections/pulse/projects', token);
  assert.equal(projects.status, 200, JSON.stringify(projects.body));
  const link = { ...token, projectId: PROJECT.id };
  const people = await owner.post('/api/connections/pulse/people', link);
  const personId = people.body.people[0].id;
  const saved = await owner.post('/api/connections/pulse', { ...link, personId });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
}

/** Cards assigned before the first look count as old, so a new one must come after it. */
async function firstLook(looks: () => number) {
  for (let i = 0; i < 60 && looks() === 0; i++) await sleep(500);
  assert.ok(looks() > 0, 'the watcher never read the board');
}

/** Waits for the watcher, which looks every 10 seconds. */
async function startedRun(owner: Person): Promise<string> {
  for (let i = 0; i < 60; i++) {
    const view = (await owner.get('/api/connections')) as ConnectionsView;
    const [assignment] = view.assignments;
    if (assignment?.runId) return assignment.runId;
    if (assignment?.reason) assert.fail(assignment.reason);
    await sleep(500);
  }
  return assert.fail('no run started by itself');
}

async function joinedFactory() {
  const made = await testFactory();
  const outside = internet(made.remotePath, OWNER);
  const choices: Choices = {
    fetch: outside.fetch,
    googleToken: async () => GEMINI_TOKEN,
    remoteUrlFor: () => made.settings.repo.remoteUrl,
  };
  return { made, outside, choices };
}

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
