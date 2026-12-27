/** Finds the person here behind an approving review, or why the review does not count. */

import type { User } from '#contracts/ports/accounts/people.ts';
import type { Review } from '#contracts/ports/work/code-host.ts';
import { can } from '#features/access/access.ts';

export type People = {
  people: { get(id: string): Promise<User | null> };
  /** The person here who connected this GitHub account. */
  userOfGitHub: (githubId: number) => Promise<string | null>;
};

/** The commit the factory checked, and the newest commit on the pull request. */
export type Heads = { checked: string; live: string };

export async function whoApproved(
  { people, userOfGitHub }: People,
  heads: Heads,
  review: Review,
): Promise<{ email: string } | { why: string }> {
  if (heads.live !== heads.checked)
    return { why: `This branch now has commits the factory did not check (${short(heads.live)}).` };
  if (review.commit !== heads.checked)
    return { why: `The factory checked ${short(heads.checked)}. Look at it and approve again.` };
  const id = await userOfGitHub(review.reviewerId);
  const person = id === null ? null : await people.get(id);
  if (!person) return { why: 'Sign in to the factory and connect GitHub, then approve again.' };
  if (!person.active || !person.role || !can(person.role, 'approve-merge'))
    return { why: 'Approving a merge needs the owner role in the factory.' };
  return { email: person.email };
}

function short(commit: string): string {
  return commit.slice(0, 7);
}
