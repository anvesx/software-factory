/** Stands in for GitHub: the App, its one installation, and one repo that is a real git folder. */
import { generateKeyPairSync } from 'node:crypto';
import { git } from '#packages/git-room/git.ts';
import { pullRequests } from './pull-requests.ts';

export const REPO = { id: 77, owner: 'acme', name: 'greetings' };
export const INSTALLATION = 5;
const HOME = `/repos/${REPO.owner}/${REPO.name}`;

const inAnHour = () => new Date(Date.now() + 3_600_000).toISOString();

function newApp() {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pem = privateKey.export({ type: 'pkcs1', format: 'pem' });
  return { id: 1, slug: 'factory-app', client_id: 'Iv1.app', client_secret: 'app-secret', pem };
}

const repository = {
  id: REPO.id,
  full_name: `${REPO.owner}/${REPO.name}`,
  default_branch: 'main',
  archived: false,
  permissions: { push: true },
};

/** Answers that do not change while the test runs, by method and path. */
const FIXED: Record<string, () => object> = {
  'POST /login/oauth/access_token': () => ({ access_token: 'user-token', expires_in: 28_800 }),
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

  async function file(path: string): Promise<Response> {
    const text = await inRepo('show', `main:${path}`).catch(() => null);
    if (text === null) return Response.json({ message: 'Not Found' }, { status: 404 });
    const content = Buffer.from(text).toString('base64');
    return Response.json({ type: 'file', encoding: 'base64', content, sha: 'file-sha' });
  }

  return async (request: Request, url: URL): Promise<Response | undefined> => {
    const { pathname } = url;
    const fixed = FIXED[`${request.method} ${pathname}`];
    if (fixed) return Response.json(fixed());
    if (pathname.startsWith('/app-manifests/')) return Response.json(newApp(), { status: 201 });
    if (pathname === `${HOME}/git/ref/heads/main`) {
      const sha = (await inRepo('rev-parse', 'main')).trim();
      return Response.json({ object: { sha } });
    }
    const contents = `${HOME}/contents/`;
    if (pathname.startsWith(contents))
      return file(decodeURIComponent(pathname.slice(contents.length)));
    return pulls(request, url);
  };
}
