/** Helpers for read-file.test.ts files. */
import { repoFileReader } from './read-file.ts';

export const TOKEN = 'ghs_secret123';
export const ROOT = 'https://api.github.com/repos/ana/shop';
const BRANCH = 'release/2';
export const base64 = (text: string) => Buffer.from(text).toString('base64');

/** GitHub, answering only the addresses it is given, and files only on the branch `BRANCH`. */
export function reader(answers: Record<string, unknown>) {
  const logins: (string | null)[] = [];
  const fetch = async (url: unknown, request?: RequestInit) => {
    logins.push(new Headers(request?.headers).get('authorization'));
    const [address = '', query] = String(url).split('?');
    const onBranch =
      !address.includes('/contents/') || query === `ref=${encodeURIComponent(BRANCH)}`;
    const answer = onBranch ? answers[address] : undefined;
    if (answer === undefined) return Response.json({ message: 'Not Found' }, { status: 404 });
    return answer instanceof Response ? answer : Response.json(answer);
  };
  const read = repoFileReader({
    owner: 'ana',
    repo: 'shop',
    branch: BRANCH,
    token: async () => TOKEN,
    fetch,
  });
  return { read, logins };
}
