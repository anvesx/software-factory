/** The code host on GitHub: pull requests are opened, read and merged over its REST API. */
import type { CodeHost, NewPullRequest } from '#contracts/ports/work/code-host.ts';
import { restApi } from './api.ts';
import { merge } from './merge.ts';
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
    mainCommit: () => mainCommit(call, root),
    openPullRequest: (request) => openPullRequest(call, root, owner, request),
    getPullRequest: async (number) => toPullRequest(await read(number)),
    reviews: (number) => readReviews(call, `${root}/pulls/${number}`),
    comment: (number, text) => call('POST', `${root}/issues/${number}/comments`, { body: text }),
    merge: (number, expectedCommit) => merge(read, call, { root, number, expectedCommit }),
  };
}

async function mainCommit(call: ReturnType<typeof restApi>, root: string): Promise<string> {
  const ref = await call<{ object: { sha: string } }>('GET', `${root}/git/ref/heads/main`);
  return ref.object.sha;
}

async function openPullRequest(
  call: ReturnType<typeof restApi>,
  root: string,
  owner: string,
  { branch, title, body }: NewPullRequest,
) {
  const query = new URLSearchParams({ head: `${owner}:${branch}`, state: 'open' });
  const [open] = await call<GitHubPull[]>('GET', `${root}/pulls?${query}`);
  if (open) {
    return toPullRequest(
      await call<GitHubPull>('PATCH', `${root}/pulls/${open.number}`, { title, body }),
    );
  }
  return toPullRequest(
    await call<GitHubPull>('POST', `${root}/pulls`, { head: branch, base: 'main', title, body }),
  );
}
