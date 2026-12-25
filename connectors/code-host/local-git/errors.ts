/** What the local code host refuses, by name. */
export class MissingBranch extends Error {
  constructor(branch: string) {
    super(`Branch ${branch} does not exist`);
    this.name = 'MissingBranch';
  }
}

export class MissingPullRequest extends Error {
  constructor(number: number) {
    super(`Pull request ${number} does not exist`);
    this.name = 'MissingPullRequest';
  }
}

export class PullRequestClosed extends Error {
  constructor(number: number) {
    super(`Pull request ${number} is closed`);
    this.name = 'PullRequestClosed';
  }
}
