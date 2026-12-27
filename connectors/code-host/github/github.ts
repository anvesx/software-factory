/** The code host on GitHub: pull requests are opened, read and merged over its REST API. */
import type { CodeHost, NewPullRequest } from '#contracts/ports/work/code-host.ts';
import { HeadMoved } from '#contracts/ports/work/code-host.ts';
import { GitHubFailed, restApi } from './api.ts';
import type { GitHubPull } from './pull-request.ts';
import { toPullRequest } from './pull-request.ts';
import { readReviews } from './reviews/reviews.ts';

export async function gitHub(options: {
  owner: string;
  repo: string;
  token: () => Promise<string>;
  apiUrl?: string;
  fetch?: typeof globalThis.fetch;
}): Promise<CodeHost> {
  const { owner, repo, token } = options;
  const apiUrl = options.apiUrl ?? 'https://api.github.com';
  const call = restApi({ apiUrl, token, fetch: options.fetch ?? globalThis.fetch });
  const root = `/repos/${owner}/${repo}`;
  const login = encodeURIComponent(await token());
  const read = (number: number) => call<GitHubPull>('GET', `${root}/pulls/${number}`);

  return {
    remoteUrl: `https://x-access-token:${login}@github.com/${owner}/${repo}.git`,

    async mainCommit() {
      const ref = await call<{ object: { sha: string } }>('GET', `${root}/git/ref/heads/main`);
      return ref.object.sha;
    },

    async openPullRequest({ branch, title, body }: NewPullRequest) {
      const query = new URLSearchParams({ head: `${owner}:${branch}`, state: 'open' });
      const [open] = await call<GitHubPull[]>('GET', `${root}/pulls?${query}`);
      if (open) {
        const text = { title, body };
        return toPullRequest(await call<GitHubPull>('PATCH', `${root}/pulls/${open.number}`, text));
      }
      const request = { head: branch, base: 'main', title, body };
      return toPullRequest(await call<GitHubPull>('POST', `${root}/pulls`, request));
    },

    async getPullRequest(number) {
      return toPullRequest(await read(number));
    },

    reviews: (number) => readReviews(call, `${root}/pulls/${number}`),

    async comment(number, text) {
      await call('POST', `${root}/issues/${number}/comments`, { body: text });
    },

    async merge(number, expectedCommit) {
      const pull = await read(number);
      if (pull.merged_at) {
        // Something merged that nobody approved is not this merge having worked.
        if (pull.head.sha !== expectedCommit) throw new HeadMoved(number);
        if (pull.merge_commit_sha) return pull.merge_commit_sha;
      }
      const request = { sha: expectedCommit, merge_method: 'squash' };
      try {
        const path = `${root}/pulls/${number}/merge`;
        return (await call<{ sha: string }>('PUT', path, request)).sha;
      } catch (error) {
        if (error instanceof GitHubFailed && error.status === 409) throw new HeadMoved(number);
        throw error;
      }
    },
  };
}
