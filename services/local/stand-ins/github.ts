/** Stands in for GitHub: the App, its one installation, and one repo that is a real git folder. */
import { generateKeyPairSync } from 'node:crypto';
import { git } from '#packages/git-room/git.ts';
import { repoReads } from './github-files.ts';
import { pullRequests } from './pull-requests.ts';

export const REPO = { id: 77, owner: 'acme', name: 'greetings' };
export const INSTALLATION = 5;
/** Who signs in, by the code their browser brings back. */
const ACCOUNTS: Record<string, { id: number; login: string }> = {
  'signed-in': { id: 501, login: 'ana' },
  'second-person': { id: 502, login: 'ben' },
};
export function account(code: string) {
  const known = ACCOUNTS[code];
  if (!known) throw new Error(`Nobody signs in with the code ${code}`);
  return known;
}

const HOME = `/repos/${REPO.owner}/${REPO.name}`;

const repository = {
  id: REPO.id,
  full_name: `${REPO.owner}/${REPO.name}`,
  default_branch: 'main',
  archived: false,
  permissions: { push: true },
};

/** Answers that do not change while the test runs, by method and path. */
const FIXED: Record<string, () => object> = {
  'GET /user/installations': () => ({ total_count: 1, installations: [{ id: INSTALLATION }] }),
  [`GET /user/installations/${INSTALLATION}/repositories`]: () => ({
    total_count: 1,
    repositories: [repository],
  }),
  [`POST /app/installations/${INSTALLATION}/access_tokens`]: () => ({
    token: 'installation-token',
    expires_at: inAnHour(),
  }),
};

export function gitHubSite(remotePath: string) {
  const inRepo = (...args: string[]) => git(['--git-dir', remotePath, ...args]);
  const pulls = pullRequests(HOME, inRepo);
  const read = repoReads(HOME, inRepo);
  const answer = async (request: Request, url: URL): Promise<Response | undefined> =>
    (await accountAnswer(request, url.pathname)) ?? (await read(url)) ?? pulls.answer(request, url);
  return { answer, approve: pulls.approve, comments: pulls.comments };
}

/** What is about the App and the person signing in, not about the repo. */
async function accountAnswer(request: Request, pathname: string): Promise<Response | undefined> {
  const fixed = FIXED[`${request.method} ${pathname}`];
  if (fixed) return Response.json(fixed());
  const signedIn = await signIn(request, pathname);
  if (signedIn) return signedIn;
  if (pathname.startsWith('/app-manifests/')) return Response.json(newApp(), { status: 201 });
  return undefined;
}

/** A person's token names their code, so `/user` can tell people apart. */
async function signIn(request: Request, pathname: string): Promise<Response | undefined> {
  if (pathname === '/login/oauth/access_token')
    return Response.json({ access_token: (await request.json()).code, expires_in: 28_800 });
  const code = request.headers.get('authorization')?.replace('Bearer ', '') ?? '';
  return pathname === '/user' ? Response.json(ACCOUNTS[code]) : undefined;
}

function newApp() {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pem = privateKey.export({ type: 'pkcs1', format: 'pem' });
  return { id: 1, slug: 'factory-app', client_id: 'Iv1.app', client_secret: 'app-secret', pem };
}

function inAnHour(): string {
  return new Date(Date.now() + 3_600_000).toISOString();
}
