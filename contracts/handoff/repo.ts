/** What the factory knows about one connected repo: how to prepare it and how to test it. */
export type RepoProfile = {
  name: string;
  remoteUrl: string;
  /** Prepares a fresh copy without network, such as an offline install. */
  setup: string[];
  /** Runs one or more test files. The step adds the file paths at the end. */
  testFiles: string[];
  /** Runs the repo's whole check. */
  fullCheck: string[];
  /** Files no agent may change. */
  protectedPaths: string[];
};
