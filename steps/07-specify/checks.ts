/** The checks each set of tests must pass before it counts. A throw goes back to the writer. */
import type { TestFile, TestSet } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Worker } from '#contracts/ports/agent.ts';
import type { Sandbox } from '#contracts/ports/sandbox.ts';
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import { runTests, runTestsWithOutput } from '#packages/test-run/run-tests.ts';
import { checkTestPaths, MOST_COPIES, readFiles, readNames, TEST_FILE } from './answer.ts';
import type { CleanRoom } from './clean-room.ts';

const MOST_OUTPUT = 2_000;

export type Bench = {
  root: string;
  ticket: Ticket;
  repo: RepoProfile;
  sandbox: Sandbox;
  inRoom: CleanRoom;
  repoFiles: string[];
};

/** New tests must fail an assertion on today's code. Backfill tests and nothing else must pass on it. */
export function newTests(bench: Bench, worker: Worker, taken: TestSet | null) {
  const { root, ticket, repo, sandbox } = bench;
  const want = ticket.type === 'test-backfill' ? 'passed' : 'failed';
  return async (value: unknown): Promise<TestSet> => {
    const files = readFiles(value);
    const hidden = taken !== null;
    await checkTestPaths(files, { root, ticket, repo, taken: taken?.files ?? [], hidden });
    const names = readNames(value, files);
    return bench.inRoom(files, async (tidied) => {
      const set = { worker, files: tidied, names };
      const { outcomes, output, crashed } = await runTestsWithOutput(sandbox, repo, root, set);
      const wrong = outcomes.filter((each) => each.result !== want);
      if (wrong.length > 0) {
        const found = wrong.map((each) => `${each.name}: ${each.result}`).join(', ');
        const unrun = wrong.some((each) => each.result === 'not-run');
        const why = unrun ? `\n${output.slice(-MOST_OUTPUT)}` : '';
        throw new Error(`Every test must be reported as ${want}. Got ${found}${why}`);
      }
      if (want === 'failed' && crashed.length > 0) {
        const told = `A test must fail on an assertion, not on a crash. Crashed: ${crashed.join(', ')}`;
        throw new Error(`${told}\n${output.slice(-MOST_OUTPUT)}`);
      }
      return set;
    });
  };
}

/** For backfill: copies of source files, each broken so that the visible tests notice. */
export function brokenCopies(bench: Bench, worker: Worker, visible: TestSet) {
  return async (value: unknown): Promise<TestSet> => {
    const copies = readFiles(value, MOST_COPIES);
    const caught = new Set<string>();
    const tidiedCopies: TestFile[] = [];
    for (const copy of copies) {
      if (!bench.repoFiles.includes(copy.path) || TEST_FILE.test(copy.path)) {
        throw new Error(`${copy.path} is not a source file of the repo`);
      }
      await bench.inRoom([...visible.files, copy], async (tidied) => {
        const outcomes = await runTests(bench.sandbox, bench.repo, bench.root, visible);
        const failed = outcomes.filter((each) => each.result === 'failed');
        if (failed.length === 0) throw new Error(`The copy of ${copy.path} breaks no test`);
        for (const each of failed) caught.add(each.name);
        tidiedCopies.push(...tidied.slice(-1));
      });
    }
    // The writer must not learn the visible tests, so give a count and no names.
    const missed = visible.names.filter((name) => !caught.has(name)).length;
    if (missed > 0) throw new Error(`${missed} tests still pass against every copy`);
    return { worker, files: tidiedCopies, names: visible.names };
  };
}
