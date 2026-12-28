/** Stand-ins for Pulse and GitHub that write down every call. */
import type { GitHubAccount, OfferedRepo } from '#contracts/ports/accounts/github-account.ts';
import type { PulseAccount } from '#contracts/ports/accounts/pulse-account.ts';
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';

export const URL_ONE = 'https://pulse.test';
export const TOKEN = 'pulse-token-9';
export const APP = {
  id: 7,
  slug: 'fab',
  clientId: 'cid',
  clientSecret: 'shh-app',
  privateKey: 'PEM-key',
};
export const GRANT = { token: 'ghu-grant', expiresAt: '2026-01-01T08:00:00.000Z' };
/** Notes a call, then gives the answer. */
type Outside = <T>(name: string, input: unknown[], answer: T) => Promise<T>;

export function testServices(calls: unknown[][]) {
  const repos: OfferedRepo[] = [
    { ...link(1, 11, 'good'), problem: null },
    { ...link(2, 22, 'old'), problem: 'This repo is archived' },
    { ...link(3, 33, 'other', 'dev'), problem: null },
  ];
  /** `broken.with`, when set, is thrown by every outside call. */
  const broken: { with: Error | null } = { with: null };
  const outside: Outside = (name, input, answer) => {
    calls.push([name, ...input]);
    return broken.with ? Promise.reject(broken.with) : Promise.resolve(answer);
  };
  const github: GitHubAccount = {
    createApp: (code) => outside('createApp', [code], APP),
    signInUrl: (app, attempt) =>
      `https://github.com/login?client=${app.clientId}&${new URLSearchParams(attempt)}`,
    finishSignIn: (_app, answer) => outside('finishSignIn', [answer], GRANT),
    whoIs: (grant) => outside('whoIs', [grant.token], { id: 501, login: 'ann-gh' }),
    repos: (grant) => outside('repos', [grant.token], repos),
    installUrl: (app, state) => `https://github.com/apps/${app.slug}?state=${state}`,
    repoToken: (_app, repo) => outside('repoToken', [repo.repo], 'ghs-token'),
    branchExists: (_app, repo, branch) =>
      outside('branchExists', [repo.repo, branch], branch !== 'no-such-branch'),
  };
  return { pulse: testPulse(outside), github, broken };
}

function testPulse(outside: Outside): PulseAccount {
  const known = (token: string) => {
    if (token !== TOKEN) throw new PulseRefused('Pulse did not accept this token');
  };
  return {
    projects: async (login) => {
      known(login.token);
      return outside('projects', [login.url], [{ id: 'p1', name: 'Factory' }]);
    },
    people: async (login, projectId) => {
      known(login.token);
      return outside(
        'people',
        [login.url, projectId],
        [
          { id: 'u1', name: 'Ann' },
          { id: 'u2', name: 'Bob' },
        ],
      );
    },
  };
}

export function link(
  installationId: number,
  repositoryId: number,
  repo: string,
  parentBranch = 'main',
) {
  return { installationId, repositoryId, owner: `org${installationId}`, repo, parentBranch };
}
