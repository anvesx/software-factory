/** The pull request half of the GitHub stand-in. A merge really merges in the git folder. */
import type { InRepo, Pull } from './pull-changes.ts';
import { mergePull, openPull } from './pull-changes.ts';

type Repo = { home: string; inRepo: InRepo; pulls: Pull[] };

export function pullRequests(home: string, inRepo: InRepo) {
  const repo: Repo = { home, inRepo, pulls: [] };
  const reviews: object[] = [];
  const comments: string[] = [];

  /** Somebody presses Approve on the newest pull request, as it is now. */
  function approve(user: { id: number; login: string }) {
    reviews.push({ user, state: 'APPROVED', commit_id: repo.pulls.at(-1)?.head.sha });
  }

  const answer = async (request: Request, url: URL): Promise<Response | undefined> => {
    if (url.pathname === `${home}/pulls`) return listOrOpen(repo, request, url);
    if (/\/issues\/\d+\/comments$/.test(url.pathname)) return keepComment(comments, request);
    if (url.pathname.endsWith('/reviews')) return Response.json(reviews);
    return readOrMerge(repo, request, url);
  };
  return { answer, approve, comments };
}

async function listOrOpen(repo: Repo, request: Request, url: URL): Promise<Response> {
  if (request.method === 'POST') return openPull(repo, await request.json());
  const branch = url.searchParams.get('head')?.split(':').at(-1);
  return Response.json(repo.pulls.filter((pull) => !branch || pull.head.ref === branch));
}

async function keepComment(comments: string[], request: Request): Promise<Response> {
  comments.push((await request.json()).body);
  return Response.json({ id: comments.length });
}

async function readOrMerge(repo: Repo, request: Request, url: URL): Promise<Response | undefined> {
  const [, number, action] = url.pathname.match(/\/pulls\/(\d+)(\/merge)?$/) ?? [];
  const pull = repo.pulls.find((one) => String(one.number) === number);
  if (!pull) return undefined;
  return action ? mergePull(repo.inRepo, pull, (await request.json()).sha) : Response.json(pull);
}
