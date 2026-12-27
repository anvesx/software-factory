/** The pull request half of the GitHub stand-in. A merge really merges in the git folder. */
type InRepo = (...args: string[]) => Promise<string>;
type Pull = {
  number: number;
  html_url: string;
  state: string;
  title: string;
  body: string;
  head: { ref: string; sha: string };
  merged_at: string | null;
  merge_commit_sha: string | null;
};

export function pullRequests(home: string, inRepo: InRepo) {
  const pulls: Pull[] = [];
  const reviews: object[] = [];
  const comments: string[] = [];
  const commitOf = async (ref: string) => (await inRepo('rev-parse', ref)).trim();

  async function open(asked: { title: string; body: string; head: string }): Promise<Response> {
    const number = pulls.length + 1;
    const pull: Pull = {
      number,
      html_url: `https://github.com${home.replace('/repos', '')}/pull/${number}`,
      state: 'open',
      title: asked.title,
      body: asked.body,
      head: { ref: asked.head, sha: await commitOf(asked.head) },
      merged_at: null,
      merge_commit_sha: null,
    };
    pulls.push(pull);
    return Response.json(pull, { status: 201 });
  }

  async function merge(pull: Pull, expected: string): Promise<Response> {
    const head = await commitOf(pull.head.ref);
    if (head !== expected) return Response.json({ message: 'Head moved' }, { status: 409 });
    await inRepo('update-ref', 'refs/heads/main', head);
    const merged_at = new Date().toISOString();
    Object.assign(pull, { state: 'closed', merged_at, merge_commit_sha: head });
    return Response.json({ sha: head, merged: true });
  }

  /** Somebody presses Approve on the newest pull request, as it is now. */
  function approve(user: { id: number; login: string }) {
    reviews.push({ user, state: 'APPROVED', commit_id: pulls.at(-1)?.head.sha });
  }

  const answer = async (request: Request, url: URL): Promise<Response | undefined> => {
    if (url.pathname === `${home}/pulls`) {
      if (request.method === 'POST') return open(await request.json());
      const branch = url.searchParams.get('head')?.split(':').at(-1);
      return Response.json(pulls.filter((pull) => !branch || pull.head.ref === branch));
    }
    if (/\/issues\/\d+\/comments$/.test(url.pathname)) {
      comments.push((await request.json()).body);
      return Response.json({ id: comments.length });
    }
    if (url.pathname.endsWith('/reviews')) return Response.json(reviews);
    const [, number, action] = url.pathname.match(/\/pulls\/(\d+)(\/merge)?$/) ?? [];
    const pull = pulls.find((one) => String(one.number) === number);
    if (!pull) return undefined;
    return action ? merge(pull, (await request.json()).sha) : Response.json(pull);
  };
  return { answer, approve, comments };
}
