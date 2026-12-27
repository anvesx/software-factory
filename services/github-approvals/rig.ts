/** A run that waits for its merge approval, the people here, and a pull request with reviews. */

import type { Run } from '#contracts/handoff/run.ts';
import type { CodeHost, PullRequest } from '#contracts/ports/work/code-host.ts';
import { FakeSigner } from '#packages/test-kit/fakes.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { githubApprovals } from './github-approvals.ts';
import { ACCOUNTS, HEAD, makeHost, PEOPLE, rigGitHub, rigPull } from './rig-people.ts';

type WatcherParts = {
  store: MemoryRunStore;
  clock: { now: number };
  host: (runId: string) => CodeHost;
  logged: string[];
};

export async function rig() {
  const store = new MemoryRunStore();
  const github = rigGitHub();
  const pull = rigPull();
  const comments: string[] = [];
  const logged: string[] = [];
  const clock = { now: 1_000_000 };
  const host = makeHost(github, pull, comments);
  const add = (id: string, options?: { opened?: boolean }) => addRun(store, pull, id, options);
  const evidence = await add('run-1');
  const watcher = makeWatcher({ store, clock, host, logged });
  const waits = async (id = 'run-1') => (await store.get(id))?.waitingFor === 'merge-approval';
  const later = async (ms = 10_000) => {
    clock.now += ms;
    await watcher.tick();
  };
  const again = () => makeWatcher({ store, clock, host, logged });
  return {
    store,
    github,
    pull,
    comments,
    logged,
    clock,
    evidence,
    add,
    again,
    waits,
    later,
    watcher,
  };
}

async function addRun(
  store: MemoryRunStore,
  pull: PullRequest,
  id: string,
  { opened = true } = {},
) {
  const run = await store.create(sampleRun({ id, ticketId: `V1-${id}`, state: 'in-review' }));
  const change: Run = { ...run, waitingFor: 'merge-approval' };
  const waiting = await store.save(run, change, 'asha@example.com', 'Started');
  const evidence = store.evidence(waiting);
  const patch = { base: 'b', commit: HEAD, tree: 't', patchId: 'p1', worker: 'w' };
  await evidence.add('patch', patch);
  if (opened) {
    const { number, url } = pull;
    await evidence.add('pull-request', { number, url, headCommit: HEAD, base: 'b', patchId: 'p1' });
  }
  return evidence;
}
function makeWatcher({ store, clock, host, logged }: WatcherParts) {
  return githubApprovals({
    store,
    customerId: 'devx',
    signer: new FakeSigner(),
    now: () => clock.now,
    people: { get: async (id: string) => PEOPLE.find((each) => each.id === id) ?? null },
    userOfGitHub: async (id: number) => ACCOUNTS[id] ?? null,
    hostFor: async (run) => host(run.id),
    log: (line: string) => void logged.push(line),
  });
}
