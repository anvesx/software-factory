/** The remote that holds the code and the pull requests. Local: a bare git repo. Cloud: GitHub. */

export type PullRequest = {
  number: number;
  url: string;
  branch: string;
  title: string;
  body: string;
  headCommit: string;
  state: 'open' | 'merged' | 'closed';
};

export type NewPullRequest = { branch: string; title: string; body: string };

export interface CodeHost {
  /** A URL or path that `git fetch` and `git push` accept. */
  readonly remoteUrl: string;
  mainCommit(): Promise<string>;
  /** If one is already open for this branch, gives it this title and body instead of opening a second. */
  openPullRequest(request: NewPullRequest): Promise<PullRequest>;
  getPullRequest(number: number): Promise<PullRequest>;
  comment(number: number, text: string): Promise<void>;
  /** Merges only when the head is still `expectedCommit`; otherwise throws `HeadMoved`. */
  merge(number: number, expectedCommit: string): Promise<string>;
}

export class HeadMoved extends Error {
  constructor(number: number) {
    super(`Pull request ${number} changed after it was approved`);
    this.name = 'HeadMoved';
  }
}
