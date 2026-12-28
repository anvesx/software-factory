/** The people and GitHub stand-ins used by the approval tests. */
import type { User } from '#contracts/ports/accounts/people.ts';
import type { CodeHost, PullRequest, Review } from '#contracts/ports/work/code-host.ts';

export const HEAD = 'abc1234def';
export const ACCOUNTS: Record<number, string> = {
  1: 'olga',
  2: 'asha',
  3: 'finn',
  4: 'gone',
  5: 'omar',
};

const user = (id: string, over: Partial<User> = {}): User => ({
  ...{ id, email: `${id}@example.com`, name: id, role: 'owner', active: true },
  ...{ createdAt: '2026-01-01T00:00:00.000Z', lastSignInAt: null, ...over },
});
export const PEOPLE = [
  user('olga'),
  user('asha'),
  user('omar'),
  user('finn', { role: 'approver' }),
  user('gone', { active: false }),
];

export const review = (reviewerId: number, over: Partial<Review> = {}): Review => ({
  ...{ reviewerId, reviewer: `gh-${reviewerId}`, verdict: 'approved', commit: HEAD, ...over },
});

export type RigGitHub = {
  muted: boolean;
  during: () => Promise<void>;
  reviews: Review[];
  asked: string[];
  broken: string;
};

export function rigGitHub(): RigGitHub {
  return { muted: false, during: async () => undefined, reviews: [], asked: [], broken: '' };
}

export function rigPull(): PullRequest {
  return {
    ...{ number: 7, url: 'https://github.test/7', branch: 'factory/x', base: 'main' },
    ...{ title: 'T', body: 'B', headCommit: HEAD, state: 'open' },
  };
}

export function makeHost(
  github: RigGitHub,
  pull: PullRequest,
  comments: string[],
): (runId: string) => CodeHost {
  return (runId) => ({
    remoteUrl: 'https://github.test/repo.git',
    parentCommit: async () => HEAD,
    openPullRequest: async () => pull,
    getPullRequest: async () => pull,
    reviews: async () => askForReviews(github, runId),
    comment: async (number, text) => recordComment(github, comments, number, text),
    merge: async () => HEAD,
  });
}

async function askForReviews(github: RigGitHub, runId: string): Promise<Review[]> {
  github.asked.push(runId);
  if (github.broken === runId) throw new Error('GitHub is down');
  await github.during();
  return github.reviews;
}

function recordComment(github: RigGitHub, comments: string[], number: number, text: string): void {
  if (github.muted) throw new Error('GitHub took no comment');
  comments.push(`${number}: ${text}`);
}
