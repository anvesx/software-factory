/** What the factory knows about one connected repo: how to prepare it and how to test it. */
import type { TestSet } from './evidence.ts';

export type RepoProfile = {
  name: string;
  remoteUrl: string;
  /** The branch this run starts from and sends its pull request to. */
  parentBranch: string;
  /** Prepares a fresh copy without network, such as an offline install. */
  setup: string[];
  /** Formats files in place, so an agent's layout never fails the full check. */
  tidy: string[];
  /** Checks files without changing them. The step adds the file paths at the end. */
  lintFiles: string[];
  /** Type-checks the whole repo. */
  typeCheck: string[];
  /** Runs test files and prints one line per test. The step adds the file paths at the end. */
  testFiles: string[];
  /** How the runner reports one test. `{name}` stands for the test's name. */
  passedLine: string;
  failedLine: string;
  /** The line the runner prints inside the report of a test that failed an assertion. */
  assertedLine: string;
  /** Two tests with known results. They prove the runner still tells the truth. The failing one
   * must also work at the end of another test file, where it shows the built code did not switch
   * assertions off. So it uses `await import(...)`, not `import`, and declares no top-level name. */
  traps: { pass: TestSet; fail: TestSet };
  /** Runs the repo's whole check. */
  fullCheck: string[];
  /** Files no agent may change. */
  protectedPaths: string[];
};
