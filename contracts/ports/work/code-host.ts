/** The remote that holds the code and the pull requests. Local: a bare git repo. Cloud: GitHub. */

export type PullRequest = {
  number: number;
  url: string;
  branch: string;
  /** The branch it will be merged into. */
  base: string;
  title: string;
  body: string;
  headCommit: string;
  state: 'open' | 'merged' | 'closed';
};

export type NewPullRequest = { branch: string; title: string; body: string };

/** `reviewerId` is GitHub's number for the account: a login can be renamed, this cannot. */
export type Review = {
  reviewerId: number;
  reviewer: string;
  verdict: 'approved' | 'changes-requested' | 'dismissed';
  /** The commit the reviewer was looking at. */
  commit: string;
};

/** Made for one repo and one parent branch: every pull request it opens targets that branch. */
export interface CodeHost {
  /** A URL or path that `git fetch` and `git push` accept. */
  readonly remoteUrl: string;
  /** The newest commit on the parent branch. */
  parentCommit(): Promise<string>;
  /** If one is already open for this branch, gives it this title and body instead of opening a second. */
  openPullRequest(request: NewPullRequest): Promise<PullRequest>;
  getPullRequest(number: number): Promise<PullRequest>;
  /** Oldest first. Reviews without a verdict are left out. */
  reviews(number: number): Promise<Review[]>;
  comment(number: number, text: string): Promise<void>;
  /** Merges only when the head is still `expectedCommit` (else `HeadMoved`) and the pull request
   * still targets the parent branch (else `BaseMoved`). */
  merge(number: number, expectedCommit: string): Promise<string>;
}

export class HeadMoved extends Error {
  constructor(number: number) {
    super(`Pull request ${number} changed after it was approved`);
    this.name = 'HeadMoved';
  }
}

export class BaseMoved extends Error {
  constructor(number: number) {
    super(`Pull request ${number} no longer targets the branch this run started from`);
    this.name = 'BaseMoved';
  }
}
