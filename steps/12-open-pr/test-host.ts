/** A code host in memory. One pull request per branch, as the port promises. */
import type { CodeHost, NewPullRequest, PullRequest } from '#contracts/ports/work/code-host.ts';

export class TestHost implements Pick<CodeHost, 'remoteUrl' | 'openPullRequest'> {
  readonly opened: PullRequest[] = [];
  readonly remoteUrl: string;

  constructor(remoteUrl: string) {
    this.remoteUrl = remoteUrl;
  }

  async openPullRequest(request: NewPullRequest): Promise<PullRequest> {
    const found = this.opened.find((each) => each.branch === request.branch);
    if (found) return Object.assign(found, { title: request.title, body: request.body });
    const url = `test://pr/${this.opened.length + 1}`;
    const made = { ...request, number: this.opened.length + 1, url, headCommit: '', base: 'main' };
    this.opened.push({ ...made, state: 'open' });
    return this.opened.at(-1) as PullRequest;
  }
}
