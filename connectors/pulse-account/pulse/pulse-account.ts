/** The pulse-account port: projects and people from Pulse's REST API. */
import type { PulseAccount } from '#contracts/ports/accounts/pulse-account.ts';
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';
import { normalizeMember } from './members.ts';

type Login = { url: string; token: string };

const BAD_READ = 'Pulse sent an answer the factory cannot read';

export function pulseAccount({ fetch }: { fetch?: typeof globalThis.fetch } = {}): PulseAccount {
  const doFetch = fetch ?? globalThis.fetch;
  const request = async (login: Login, path: string) => {
    try {
      const response = await doFetch(`${login.url}${path}`, {
        headers: { authorization: `Bearer ${login.token}` },
        redirect: 'manual',
        signal: AbortSignal.timeout(15_000),
      });
      if (response.status === 401 || response.status === 403) {
        throw new PulseRefused('Pulse did not accept this token');
      }
      if (!response.ok) throw new PulseRefused(`Pulse failed with status ${response.status}`);
      return response;
    } catch (error) {
      if (error instanceof PulseRefused) throw error;
      throw new PulseRefused('Pulse did not answer');
    }
  };

  const parseJson = async (response: Response): Promise<unknown> => {
    try {
      return await response.json();
    } catch {
      throw new PulseRefused(BAD_READ);
    }
  };

  return {
    async projects(login) {
      const response = await request(login, '/api/projects');
      const data = await parseJson(response);
      const projects = (data as { projects?: unknown } | null)?.projects;
      if (!Array.isArray(projects)) throw new PulseRefused(BAD_READ);
      return projects.map((project) => {
        const { id, name } = (project ?? {}) as { id?: unknown; name?: unknown };
        if (typeof id !== 'string' || typeof name !== 'string') throw new PulseRefused(BAD_READ);
        return { id, name };
      });
    },

    async people(login, projectId) {
      const response = await request(
        login,
        `/api/projects/${encodeURIComponent(projectId)}/members`,
      );
      const data = await parseJson(response);
      const members = (data as { members?: unknown } | null)?.members;
      if (!Array.isArray(members)) throw new PulseRefused(BAD_READ);
      return members.map((m) => normalizeMember(m));
    },
  };
}
