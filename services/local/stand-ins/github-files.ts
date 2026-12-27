/** The half of the GitHub stand-in that reads the repo: where main is, and what a file holds. */
import type { InRepo } from './pull-changes.ts';

export function repoReads(home: string, inRepo: InRepo) {
  const contents = `${home}/contents/`;

  async function file(path: string): Promise<Response> {
    const text = await inRepo('show', `main:${path}`).catch(() => null);
    if (text === null) return Response.json({ message: 'Not Found' }, { status: 404 });
    const content = Buffer.from(text).toString('base64');
    return Response.json({ type: 'file', encoding: 'base64', content, sha: 'file-sha' });
  }

  return async (pathname: string): Promise<Response | undefined> => {
    if (pathname === `${home}/git/ref/heads/main`) {
      const sha = (await inRepo('rev-parse', 'main')).trim();
      return Response.json({ object: { sha } });
    }
    if (!pathname.startsWith(contents)) return undefined;
    return file(decodeURIComponent(pathname.slice(contents.length)));
  };
}
