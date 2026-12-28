/** Opening and merging a pull request in the git folder, for the GitHub stand-in. */
export type InRepo = (...args: string[]) => Promise<string>;
export type Pull = {
  number: number;
  html_url: string;
  state: string;
  title: string;
  body: string;
  head: { ref: string; sha: string };
  base: { ref: string };
  merged_at: string | null;
  merge_commit_sha: string | null;
};
type Repo = { home: string; inRepo: InRepo; pulls: Pull[] };
type Asked = { title: string; body: string; head: string; base: string };

export async function openPull({ home, inRepo, pulls }: Repo, asked: Asked): Promise<Response> {
  const number = pulls.length + 1;
  const pull: Pull = {
    number,
    html_url: `https://github.com${home.replace('/repos', '')}/pull/${number}`,
    state: 'open',
    title: asked.title,
    body: asked.body,
    head: { ref: asked.head, sha: await commitOf(inRepo, asked.head) },
    base: { ref: asked.base },
    merged_at: null,
    merge_commit_sha: null,
  };
  pulls.push(pull);
  return Response.json(pull, { status: 201 });
}

async function commitOf(inRepo: InRepo, ref: string): Promise<string> {
  return (await inRepo('rev-parse', ref)).trim();
}

export async function mergePull(inRepo: InRepo, pull: Pull, expected: string): Promise<Response> {
  const head = await commitOf(inRepo, pull.head.ref);
  if (head !== expected) return Response.json({ message: 'Head moved' }, { status: 409 });
  await inRepo('update-ref', `refs/heads/${pull.base.ref}`, head);
  const merged_at = new Date().toISOString();
  Object.assign(pull, { state: 'closed', merged_at, merge_commit_sha: head });
  return Response.json({ sha: head, merged: true });
}
