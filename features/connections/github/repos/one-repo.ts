/** Changes the parent branch of one connected repo, or takes the repo off the person's list. */
import type { ApiRoute } from '#contracts/api/http.ts';
import { BadRequest, ConnectionBusy } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { isBranchName } from '#packages/git-room/branch-name.ts';
import { readInt, readString } from '../../read-body.ts';
import { connectedRepo } from './connected-repo.ts';

type Deps = {
  store: ConnectionStore;
  github: GitHubAccount;
  hasLiveRuns(userId: string, repo: string): Promise<boolean>;
};

export function oneRepoRoutes(d: Deps): ApiRoute[] {
  return [branchRoute(d), removeRoute(d)];
}

function branchRoute(d: Deps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/connections/github/branch',
    needs: 'connect',
    handle: async ({ me, body }) => {
      const link = await connectedRepo(d.store, me.id, readInt(body, 'repositoryId'));
      const branch = readString(body, 'branch');
      await refuseWhileUsed(d, me.id, link);
      await refuseUnknownBranch(d, link, branch);
      await d.store.setParentBranch(me.id, link.repositoryId, branch);
    },
  };
}

async function refuseWhileUsed(d: Deps, userId: string, { owner, repo }: GitHubLink) {
  if (await d.hasLiveRuns(userId, `${owner}/${repo}`)) throw new ConnectionBusy();
}

async function refuseUnknownBranch(d: Deps, link: GitHubLink, branch: string) {
  if (!(await isBranchName(branch))) throw new BadRequest('This is not a branch name.');
  const app = await d.store.gitHubApp();
  if (!app) throw new NotConnected('GitHub');
  if (!(await d.github.branchExists(app, link, branch)))
    throw new BadRequest(`There is no branch ${branch} in ${link.owner}/${link.repo}.`);
}

function removeRoute(d: Deps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/connections/github/remove',
    needs: 'connect',
    handle: async ({ me, body }) => {
      const link = await connectedRepo(d.store, me.id, readInt(body, 'repositoryId'));
      await refuseWhileUsed(d, me.id, link);
      await d.store.dropRepo(me.id, link.repositoryId);
    },
  };
}
