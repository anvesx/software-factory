/** The half of the GitHub stand-in that reads the repo: its branches, and what a file holds. */
import type { InRepo } from './pull-changes.ts';

export function repoReads(home: string, inRepo: InRepo) {
  const contents = `${home}/contents/`;
  const branches = `${home}/branches/`;
  const refs = `${home}/git/ref/heads/`;

  const headOf = (name: string) =>
    inRepo('rev-parse', '--verify', `refs/heads/${name}`).then(
      (found) => found.trim(),
      () => null,
    );

  async function file(path: string, at: string): Promise<Response> {
    const text = await inRepo('show', `${at}:${path}`).catch(() => null);
    if (text === null) return Response.json({ message: 'Not Found' }, { status: 404 });
    const content = Buffer.from(text).toString('base64');
    return Response.json({ type: 'file', encoding: 'base64', content, sha: 'file-sha' });
  }

  async function branch(name: string): Promise<Response> {
    const sha = await headOf(name);
    if (sha === null) return Response.json({ message: 'Branch not found' }, { status: 404 });
    return Response.json({ name, commit: { sha } });
  }

  async function ref(name: string): Promise<Response> {
    const sha = await headOf(name);
    if (sha === null) return Response.json({ message: 'Not Found' }, { status: 404 });
    return Response.json({ object: { sha } });
  }

  return async ({ pathname, searchParams }: URL): Promise<Response | undefined> => {
    if (pathname.startsWith(refs)) return ref(decodeURIComponent(pathname.slice(refs.length)));
    if (pathname.startsWith(branches))
      return branch(decodeURIComponent(pathname.slice(branches.length)));
    if (!pathname.startsWith(contents)) return undefined;
    const path = decodeURIComponent(pathname.slice(contents.length));
    return file(path, searchParams.get('ref') ?? 'main');
  };
}
