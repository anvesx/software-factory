/** What the Pulse and GitHub panels know between two drawings. */
import type { Choice, ConnectionsView, ReposView, TestView } from '#contracts/api/connections.ts';

export type Service = 'pulse' | 'github';
export type GitHubTest = TestView & { repositoryId: number };

/** Connecting Pulse, step by step. Closing the form throws the token away with it. */
export type PulseForm = {
  url: string;
  /** Kept only until Pulse is connected. It is never drawn. */
  token: string;
  /** null until the token was accepted. */
  projects: Choice[] | null;
  projectId: string;
  /** null until a project was chosen. */
  people: Choice[] | null;
};

export type ConnectState = {
  /** null until the server has answered. */
  view: ConnectionsView | null;
  form: PulseForm | null;
  /** The repos to choose from, read once the person has signed in at GitHub. */
  repos: ReposView | null;
  /** The service whose "Disconnect?" question is open. */
  asking: Service | null;
  tested: { pulse: TestView | null; github: GitHubTest | null };
  /** Changes when a button starts and when it ends, so that a slower reading knows it is old. */
  changes: number;
  /** Only an admin may create the GitHub App. */
  admin: boolean;
};

export const notConnectedYet = (): ConnectState => ({
  ...{ view: null, form: null, repos: null, asking: null, admin: false, changes: 0 },
  tested: { pulse: null, github: null },
});
