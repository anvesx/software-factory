/** What each person has connected: their Pulse project and their GitHub repo. */

export type PulseLink = {
  url: string;
  projectId: string;
  projectName: string;
  /** A card assigned to this Pulse person starts a run. */
  personId: string;
  personName: string;
};

export type GitHubLink = {
  installationId: number;
  repositoryId: number;
  owner: string;
  repo: string;
};

export type Connection = { userId: string; pulse: PulseLink | null; github: GitHubLink | null };
export type FullConnection = { userId: string; pulse: PulseLink; github: GitHubLink };

/** The one GitHub App this factory acts as. */
export type GitHubApp = {
  id: number;
  slug: string;
  clientId: string;
  clientSecret: string;
  privateKey: string;
};

export type GitHubGrant = { token: string; expiresAt: string };

/** Every token and key is sealed by the vault before it is stored. */
export interface ConnectionStore {
  of(userId: string): Promise<Connection>;
  /** The connections of active people with a role who have connected both. */
  complete(): Promise<FullConnection[]>;
  savePulse(userId: string, link: PulseLink, token: string): Promise<void>;
  /** Throws `NotConnected`. */
  pulseToken(userId: string): Promise<string>;
  dropPulse(userId: string): Promise<void>;
  saveGitHub(userId: string, link: GitHubLink): Promise<void>;
  dropGitHub(userId: string): Promise<void>;
  /** The person's own short-lived GitHub sign-in, kept only until they have picked a repo. */
  saveGrant(userId: string, grant: GitHubGrant): Promise<void>;
  /** Null when there is none, or it has expired. */
  grant(userId: string): Promise<GitHubGrant | null>;
  dropGrant(userId: string): Promise<void>;
  gitHubApp(): Promise<GitHubApp | null>;
  saveGitHubApp(app: GitHubApp): Promise<void>;
}

export class NotConnected extends Error {
  override readonly name = 'NotConnected';
  constructor(service: 'Pulse' | 'GitHub') {
    super(`${service} is not connected. Connect it on the Connectors page`);
  }
}
