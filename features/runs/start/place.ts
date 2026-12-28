/** Picks the repo and branch a run starts with, from what the card says and what is connected. */
import { BadRequest } from '#contracts/api/http.ts';
import type { Target, TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { isBranchName } from '#packages/git-room/branch-name.ts';

export type Place = { repo: string; repositoryId: number | null; parentBranch: string };

export type StartWorld = {
  tickets: TicketSource;
  /** Only the repos of the person the run is for. */
  repos: Place[];
  branchExists(place: Place, branch: string): Promise<boolean>;
};

type Connected = Pick<StartWorld, 'repos' | 'branchExists'>;

const LONGEST_QUOTE = 100;

export async function placeFor(world: Connected, target: Target): Promise<Place> {
  const found = repoFor(world.repos, target.repository);
  const place = { ...found, parentBranch: target.branch ?? found.parentBranch };
  if (!(await isThere(world, place))) throw noSuchBranch(place, target.branch !== null);
  return place;
}

function repoFor(repos: Place[], named: string | null): Place {
  return named === null ? onlyRepo(repos) : namedRepo(repos, named);
}

function onlyRepo(repos: Place[]): Place {
  const [first, second] = repos;
  if (first && !second) return first;
  throw new BadRequest(
    `You have connected ${listed(repos)}, and the card does not say which one it is for. ` +
      `Add a line such as "Repository: ${first?.repo}" to the card.`,
  );
}

function listed(repos: Place[]): string {
  const names = repos.map(({ repo }) => repo);
  const last = names.pop();
  return names.length ? `${names.join(', ')} and ${last}` : `${last}`;
}

function namedRepo(repos: Place[], named: string): Place {
  const found = repos.find(({ repo }) => repo.toLowerCase() === named.toLowerCase());
  if (found) return found;
  throw new BadRequest(
    `The card names the repository ${quoted(named)}, which you have not connected. ` +
      `You have connected ${listed(repos)}. ` +
      'Change the "Repository" line, or connect it on the Connectors screen.',
  );
}

/** Card text goes into a comment, where it must not break the layout or mention anybody. */
function quoted(text: string): string {
  return text.replace(/[`@\r\n\u2028\u2029]/g, ' ').slice(0, LONGEST_QUOTE);
}

/** A name git refuses never reaches GitHub, where it would be part of a URL. */
async function isThere({ branchExists }: Connected, place: Place): Promise<boolean> {
  const { parentBranch } = place;
  return (await isBranchName(parentBranch)) && branchExists(place, parentBranch);
}

function noSuchBranch({ repo, parentBranch }: Place, fromCard: boolean): BadRequest {
  const fix = fromCard
    ? 'Change the "Branch" line of the card.'
    : 'Add a line such as "Branch: name" to the card, ' +
      'or choose another parent branch on the Connectors screen.';
  return new BadRequest(`The branch ${quoted(parentBranch)} does not exist in ${repo}. ${fix}`);
}
