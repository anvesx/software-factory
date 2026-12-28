/** Turns GitHub's pull request JSON into the factory's `PullRequest`. */
import type { PullRequest } from '#contracts/ports/work/code-host.ts';

export type GitHubPull = {
  number: number;
  html_url: string;
  state: 'open' | 'closed';
  title: string;
  body: string | null;
  head: { ref: string; sha: string };
  base: { ref: string; sha: string };
  merged_at: string | null;
  merge_commit_sha: string | null;
};

export function toPullRequest(pull: GitHubPull): PullRequest {
  return {
    number: pull.number,
    url: pull.html_url,
    branch: pull.head.ref,
    base: pull.base.ref,
    title: pull.title,
    body: pull.body ?? '',
    headCommit: pull.head.sha,
    // GitHub calls a merged pull request closed; only `merged_at` tells them apart.
    state: pull.merged_at ? 'merged' : pull.state,
  };
}
