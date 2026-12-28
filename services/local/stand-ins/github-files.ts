/** The half of the GitHub stand-in that reads the repo: its branches, and what a file holds. */
import type { InRepo } from './pull-changes.ts';

export function repoReads(home: string, inRepo: InRepo) {
  const contents = `${home}/contents/`;
  const branches = `${home}/branches/`;

  async function file(path: string): Promise<Response> {
    const text = await inRepo('show', `main:${path}`).catch(() => null);
    if (text === null) return Response.json({ message: 'Not Found' }, { status: 404 });
    const content = Buffer.from(text).toString('base64');
    return Response.json({ type: 'file', encoding: 'base64', content, sha: 'file-sha' });
  }

  async function branch(name: string): Promise<Response> {
    const found = await inRepo('rev-parse', '--verify', `refs/heads/${name}`).catch(() => null);
    if (found === null) return Response.json({ message: 'Branch not found' }, { status: 404 });
    return Response.json({ name, commit: { sha: found.trim() } });
  }

  return async (pathname: string): Promise<Response | undefined> => {
    if (pathname === `${home}/git/ref/heads/main`) {
      const sha = (await inRepo('rev-parse', 'main')).trim();
      return Response.json({ object: { sha } });
    }
    if (pathname.startsWith(branches))
      return branch(decodeURIComponent(pathname.slice(branches.length)));
    if (!pathname.startsWith(contents)) return undefined;
    return file(decodeURIComponent(pathname.slice(contents.length)));
  };
}
