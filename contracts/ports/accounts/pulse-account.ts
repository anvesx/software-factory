/** Pulse as one person sees it while connecting: which projects and people their token shows. */
export interface PulseAccount {
  projects(login: { url: string; token: string }): Promise<{ id: string; name: string }[]>;
  people(
    login: { url: string; token: string },
    projectId: string,
  ): Promise<{ id: string; name: string }[]>;
}

/** The message is for the person. It never holds the token. */
export class PulseRefused extends Error {
  override readonly name = 'PulseRefused';
}
