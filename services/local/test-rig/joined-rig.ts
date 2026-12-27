/** The steps a person takes to connect Pulse and GitHub, against stand-ins for both. */
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { TOKEN } from '#connectors/ticket-source/pulse/fake-pulse.ts';
import type { ConnectionsView } from '#contracts/api/connections.ts';
import type { Choices } from '../env/choices.ts';
import { GEMINI_TOKEN } from '../stand-ins/gemini.ts';
import { INSTALLATION, REPO } from '../stand-ins/github.ts';
import { internet } from '../stand-ins/internet.ts';
import { PROJECT } from '../stand-ins/pulse.ts';
import { testFactory } from './test-factory.ts';
import type { Person } from './test-person.ts';

export const OWNER = 'owner@factory.local';
const PULSE = 'https://pulse.test';

export async function createGitHubApp(admin: Person) {
  const form = await admin.get('/api/connections/github/app-form');
  const state = encodeURIComponent(new URL(form.action).searchParams.get('state') ?? '');
  await admin.sentTo(`/api/connections/github/created?code=made&state=${state}`);
}

/** Signing in is enough to be known here. Only a repo's owner goes on to pick the repo. */
export async function signInToGitHub(owner: Person, code = 'signed-in') {
  const gitHubPage = await owner.sentTo('/api/connections/github/start');
  const state = encodeURIComponent(gitHubPage.searchParams.get('state') ?? '');
  await owner.sentTo(`/api/connections/github/callback?code=${code}&state=${state}`);
}

export async function connectGitHub(owner: Person) {
  await signInToGitHub(owner);
  const { repos } = await owner.get('/api/connections/github/repos');
  assert.equal(repos.length, 1);
  const picked = { installationId: INSTALLATION, repositoryId: REPO.id };
  const saved = await owner.post('/api/connections/github', picked);
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
}

export async function connectPulse(owner: Person) {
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
export async function firstLook(looks: () => number) {
  for (let i = 0; i < 60 && looks() === 0; i++) await sleep(500);
  assert.ok(looks() > 0, 'the watcher never read the board');
}

/** Waits for the watcher, which looks every 10 seconds. */
export async function startedRun(owner: Person): Promise<string> {
  for (let i = 0; i < 60; i++) {
    const view = (await owner.get('/api/connections')) as ConnectionsView;
    const [assignment] = view.assignments;
    if (assignment?.runId) return assignment.runId;
    if (assignment?.reason) assert.fail(assignment.reason);
    await sleep(500);
  }
  return assert.fail('no run started by itself');
}

export async function joinedFactory() {
  const made = await testFactory();
  const outside = internet(made.remotePath, OWNER);
  const choices: Choices = {
    fetch: outside.fetch,
    googleToken: async () => GEMINI_TOKEN,
    remoteUrlFor: () => made.settings.repo.remoteUrl,
  };
  return { made, outside, choices };
}
