/** A backfill's hidden set: broken copies of source files that prove the visible tests can fail. */
import type { TestFile, TestSet } from '#contracts/handoff/evidence.ts';
import type { Worker } from '#contracts/ports/work/agent.ts';
import { runTests } from '#packages/test-run/run-tests.ts';
import { MOST_COPIES, readFiles, TEST_FILE } from '../answer.ts';
import type { Bench } from './checks.ts';

/** For backfill: copies of source files, each broken so that the visible tests notice. */
export function brokenCopies(bench: Bench, worker: Worker, visible: TestSet) {
  return async (value: unknown): Promise<TestSet> => {
    const copies = readFiles(value, MOST_COPIES);
    const caught = new Set<string>();
    const tidiedCopies: TestFile[] = [];
    for (const copy of copies) {
      checkIsSource(bench.repoFiles, copy.path);
      const { failed, tidied } = await tryCopy(bench, visible, copy);
      for (const each of failed) caught.add(each.name);
      tidiedCopies.push(...tidied);
    }
    // The writer must not learn the visible tests, so give a count and no names.
    const missed = visible.names.filter((name) => !caught.has(name)).length;
    if (missed > 0) throw new Error(`${missed} tests still pass against every copy`);
    return { worker, files: tidiedCopies, names: visible.names };
  };
}

function checkIsSource(repoFiles: string[], file: string): void {
  if (!repoFiles.includes(file) || TEST_FILE.test(file)) {
    throw new Error(`${file} is not a source file of the repo`);
  }
}

/** `tidied` holds only the copy, as it is after the repo's tidy command. */
function tryCopy(bench: Bench, visible: TestSet, copy: TestFile) {
  return bench.inRoom([...visible.files, copy], async (tidied) => {
    const outcomes = await runTests(bench.sandbox, bench.repo, bench.root, visible);
    const failed = outcomes.filter((each) => each.result === 'failed');
    if (failed.length === 0) throw new Error(`The copy of ${copy.path} breaks no test`);
    return { failed, tidied: tidied.slice(-1) };
  });
}
