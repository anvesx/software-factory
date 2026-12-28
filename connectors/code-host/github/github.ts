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
  parentBranch: string;
  token: () => Promise<string>;
  apiUrl?: string;
  fetch?: typeof globalThis.fetch;
}): Promise<CodeHost> {
  const { owner, repo, parentBranch, token } = options;
  const apiUrl = options.apiUrl ?? 'https://api.github.com';
  const call = restApi({ apiUrl, token, fetch: options.fetch ?? globalThis.fetch });
  const root = `/repos/${owner}/${repo}`;
  const login = encodeURIComponent(await token());
  const read = (number: number) => call<GitHubPull>('GET', `${root}/pulls/${number}`);

  return {
    remoteUrl: `https://x-access-token:${login}@github.com/${owner}/${repo}.git`,
    parentCommit: () => parentCommit(call, root, parentBranch),
    openPullRequest: (request) =>
      openPullRequest(call, { root, owner, base: parentBranch, request }),
    getPullRequest: async (number) => toPullRequest(await read(number)),
    reviews: (number) => readReviews(call, `${root}/pulls/${number}`),
    comment: (number, text) => call('POST', `${root}/issues/${number}/comments`, { body: text }),
    merge: (number, expectedCommit) =>
      merge(read, call, { root, number, expectedCommit, parentBranch }),
  };
}

async function parentCommit(
  call: ReturnType<typeof restApi>,
  root: string,
  branch: string,
): Promise<string> {
  const refPath = branch.split('/').map(encodeURIComponent).join('/');
  const ref = await call<{ object: { sha: string } }>('GET', `${root}/git/ref/heads/${refPath}`);
  return ref.object.sha;
}

async function openPullRequest(
  call: ReturnType<typeof restApi>,
  options: { root: string; owner: string; base: string; request: NewPullRequest },
) {
  const { root, owner, base, request } = options;
  const { branch, title, body } = request;
  const query = new URLSearchParams({ head: `${owner}:${branch}`, state: 'open' });
  const [open] = await call<GitHubPull[]>('GET', `${root}/pulls?${query}`);
  if (open) {
    return toPullRequest(
      await call<GitHubPull>('PATCH', `${root}/pulls/${open.number}`, { title, body, base }),
    );
  }
  return toPullRequest(
    await call<GitHubPull>('POST', `${root}/pulls`, { head: branch, base, title, body }),
  );
}
