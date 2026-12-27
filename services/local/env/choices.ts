/** What a test may put in place of the real thing. `pnpm factory up` passes none of these. */

import type { GitHubLink } from '#contracts/ports/accounts/connections.ts';
import type { Login } from '#contracts/ports/accounts/login.ts';
import type { Agent } from '#contracts/ports/work/agent.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import type { Worlds } from '#services/worlds/worlds.ts';

export type Choices = {
  login?: Login;
  agent?: (sandbox: Sandbox) => Agent;
  worlds?: Worlds;
  /** Every call to Google, GitHub and Pulse goes through this. */
  fetch?: typeof globalThis.fetch;
  googleToken?: () => Promise<string>;
  /** Where git finds a repo, for a repo that is not on GitHub. */
  remoteUrlFor?: (link: GitHubLink) => string;
};
