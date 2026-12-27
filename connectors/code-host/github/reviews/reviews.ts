/** Reads the verdicts people gave on a pull request, every page of them, oldest first. */
import type { Review } from '#contracts/ports/work/code-host.ts';
import type { restApi } from '../api.ts';

const PAGE_SIZE = 100;

type GitHubReview = {
  /** Null once the person has deleted their account. */
  user: { id: number; login: string } | null;
  state: string;
  commit_id: string;
};

/** A comment or an unsent draft is not a verdict, so it is not listed here. */
const VERDICTS: Record<string, Review['verdict'] | undefined> = {
  APPROVED: 'approved',
  CHANGES_REQUESTED: 'changes-requested',
  DISMISSED: 'dismissed',
};

export async function readReviews(call: ReturnType<typeof restApi>, pull: string) {
  const reviews: Review[] = [];
  for (let page = 1; ; page++) {
    const path = `${pull}/reviews?per_page=${PAGE_SIZE}&page=${page}`;
    const given = await call<GitHubReview[]>('GET', path);
    reviews.push(...given.flatMap(toReview));
    if (given.length < PAGE_SIZE) return reviews;
  }
}

function toReview({ user, state, commit_id: commit }: GitHubReview): Review[] {
  const verdict = VERDICTS[state];
  return user && verdict ? [{ reviewerId: user.id, reviewer: user.login, verdict, commit }] : [];
}
