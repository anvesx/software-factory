/** A run that waits for its merge approval, the people here, and a pull request with reviews. */
import type { CodeHost, PullRequest, Review } from '#contracts/ports/work/code-host.ts';
import { FakeSigner } from '#packages/test-kit/fakes.ts';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import { githubApprovals } from './github-approvals.ts';
import { ACCOUNTS, HEAD, PEOPLE } from './rig-people.ts';

export async function rig() {
  const store = new MemoryRunStore();
  const github = {
    ...{ muted: false, during: async () => {} },
    reviews: [] as Review[],
    asked: [] as string[],
    broken: '',
  };
  const pull: PullRequest = {
    ...{ number: 7, url: 'https://github.test/7', branch: 'factory/x', title: 'T', body: 'B' },
    ...{ headCommit: HEAD, state: 'open' },
  };
  const comments: string[] = [];
  const logged: string[] = [];
  const clock = { now: 1_000_000 };
  const hostOf = (runId: string) =>
    ({
      reviews: async () => {
        github.asked.push(runId);
        if (github.broken === runId) throw new Error('GitHub is down');
        await github.during();
        return github.reviews;
      },
      getPullRequest: async () => pull,
      comment: async (number: number, text: string) => {
        if (github.muted) throw new Error('GitHub took no comment');
        comments.push(`${number}: ${text}`);
      },
    }) as unknown as CodeHost;
  const add = async (id: string, { opened = true } = {}) => {
    const run = await store.create(sampleRun({ id, ticketId: `V1-${id}`, state: 'in-review' }));
    const change = { ...run, waitingFor: 'merge-approval' as const };
    const waiting = await store.save(run, change, 'asha@example.com', 'Started');
    const evidence = store.evidence(waiting);
    const patch = { base: 'b', commit: HEAD, tree: 't', patchId: 'p1', worker: 'w' };
    await evidence.add('patch', patch);
    if (!opened) return evidence;
    const { number, url } = pull;
    await evidence.add('pull-request', { number, url, headCommit: HEAD, base: 'b', patchId: 'p1' });
    return evidence;
  };
  const evidence = await add('run-1');
  const again = () =>
    githubApprovals({
      ...{ store, customerId: 'devx', signer: new FakeSigner(), now: () => clock.now },
      people: { get: async (id: string) => PEOPLE.find((each) => each.id === id) ?? null },
      userOfGitHub: async (id: number) => ACCOUNTS[id] ?? null,
      hostFor: async (run) => hostOf(run.id),
      log: (line: string) => void logged.push(line),
    });
  const waits = async (id = 'run-1') => (await store.get(id))?.waitingFor === 'merge-approval';
  const watcher = again();
  /** Ten seconds later, so the watcher asks again. */
  const later = async (ms = 10_000) => {
    clock.now += ms;
    await watcher.tick();
  };
  const seen = { comments, logged, clock, evidence };
  return { store, github, pull, ...seen, add, again, waits, later, watcher };
}
