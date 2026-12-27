/** The people in the approval tests, the GitHub accounts they connected, and their reviews. */

import type { User } from '#contracts/ports/accounts/people.ts';
import type { Review } from '#contracts/ports/work/code-host.ts';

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
