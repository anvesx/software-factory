/** Lists the repos a person may pick: those they can push to and the App is installed on. */
import { z } from 'zod';
import type { GitHubGrant } from '#contracts/ports/accounts/connections.ts';
import type { OfferedRepo } from '#contracts/ports/accounts/github-account.ts';
import type { GitHubServer } from '../call.ts';
import { call } from '../call.ts';

const INSTALLATIONS = z.object({
  total_count: z.number(),
  installations: z.array(z.object({ id: z.number() })),
});
const REPOSITORIES = z.object({
  total_count: z.number(),
  repositories: z.array(
    z.object({
      id: z.number(),
      full_name: z.string().regex(/^[^/]+\/[^/]+$/),
      default_branch: z.string(),
      archived: z.boolean().default(false),
      permissions: z.object({ push: z.boolean() }).default({ push: false }),
    }),
  ),
});
type Repository = z.infer<typeof REPOSITORIES>['repositories'][number];

export async function repos(api: GitHubServer, { token }: GitHubGrant): Promise<OfferedRepo[]> {
  const offered: OfferedRepo[] = [];
  for (const { id } of await installations(api, token))
    for (const repo of await repositories(api, token, id))
      if (repo.permissions.push) offered.push(offer(id, repo));
  return offered;
}

function installations(api: GitHubServer, token: string) {
  return allPages(async (page) => {
    const path = `/user/installations?${page}`;
    const answer = await call(api, { method: 'GET', path, token, answer: INSTALLATIONS });
    return { total: answer.total_count, items: answer.installations };
  });
}

async function allPages<Item>(
  read: (page: string) => Promise<{ total: number; items: Item[] }>,
): Promise<Item[]> {
  const all: Item[] = [];
  for (let page = 1; ; page++) {
    const { total, items } = await read(`per_page=100&page=${page}`);
    all.push(...items);
    // An empty page ends it too: `total` can count what this person may not see.
    if (items.length === 0 || all.length >= total) return all;
  }
}

function repositories(api: GitHubServer, token: string, installationId: number) {
  return allPages(async (page) => {
    const path = `/user/installations/${installationId}/repositories?${page}`;
    const answer = await call(api, { method: 'GET', path, token, answer: REPOSITORIES });
    return { total: answer.total_count, items: answer.repositories };
  });
}

function offer(installationId: number, repo: Repository): OfferedRepo {
  const [owner = '', name = ''] = repo.full_name.split('/');
  return { installationId, repositoryId: repo.id, owner, repo: name, problem: problemOf(repo) };
}

function problemOf(repo: Repository): string | null {
  if (repo.archived) return 'This repository is archived.';
  if (repo.default_branch !== 'main')
    return `The default branch is ${repo.default_branch}, not main.`;
  return null;
}
