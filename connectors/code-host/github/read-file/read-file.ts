/** Reads one file of a repo's branch through GitHub's REST API. */
import { z } from 'zod';
import type { ApiOptions } from '../api.ts';
import { GitHubFailed, restApi } from '../api.ts';

const Entry = z.object({ type: z.string() });
const File = z.object({ encoding: z.string(), content: z.string(), sha: z.string() });
const Blob = z.object({ encoding: z.literal('base64'), content: z.string() });

type Options = {
  owner: string;
  repo: string;
  branch: string;
  token: ApiOptions['token'];
} & Partial<ApiOptions>;

export function repoFileReader(options: Options): (path: string) => Promise<string | null> {
  const { owner, repo, branch, token, fetch = globalThis.fetch } = options;
  const { apiUrl = 'https://api.github.com' } = options;
  const call = restApi({ apiUrl, fetch, token });
  const root = `/repos/${owner}/${repo}`;

  /** Asks GitHub, and fails unless the answer has the expected shape. */
  async function ask<T>(address: string, shape: z.ZodType<T>): Promise<T> {
    return check(address, await call<unknown>('GET', address), shape);
  }

  /** The file's text, or null when there is no file at that path. */
  return async (path) => {
    const ref = encodeURIComponent(branch);
    const address = `${root}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${ref}`;
    const found = await orMissing(call<unknown>('GET', address));
    // GitHub lists a folder as an array.
    if (found === null || Array.isArray(found)) return null;
    if (check(address, found, Entry).type !== 'file') return null;

    const file = check(address, found, File);
    if (file.encoding === 'base64') return textOf(file.content);
    // GitHub leaves out the content of a file over 1 MB. It can be read by its hash.
    return textOf((await ask(`${root}/git/blobs/${file.sha}`, Blob)).content);
  };
}

function check<T>(address: string, answer: unknown, shape: z.ZodType<T>): T {
  const result = shape.safeParse(answer);
  if (!result.success) throw new GitHubFailed(200, address, 'the answer has an unknown shape');
  return result.data;
}

async function orMissing(answer: Promise<unknown>): Promise<unknown> {
  try {
    return await answer;
  } catch (error) {
    if (error instanceof GitHubFailed && error.status === 404) return null;
    throw error;
  }
}

const textOf = (base64: string) => Buffer.from(base64, 'base64').toString('utf8');
