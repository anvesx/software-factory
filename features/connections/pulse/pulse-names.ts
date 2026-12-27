/** Looks up the names of the picked project and person, which also proves both exist in Pulse. */
import { BadRequest } from '#contracts/api/http.ts';
import type { PulseAccount } from '#contracts/ports/accounts/pulse-account.ts';

export async function fetchPulseNames(
  pulse: PulseAccount,
  login: { url: string; token: string },
  { projectId, personId }: { projectId: string; personId: string },
): Promise<{ projectName: string; personName: string }> {
  const project = (await pulse.projects(login)).find((p) => p.id === projectId);
  if (!project) throw new BadRequest('Select a project from the list.');
  const person = (await pulse.people(login, projectId)).find((p) => p.id === personId);
  if (!person) throw new BadRequest('Select a person from the list.');
  return { projectName: project.name, personName: person.name };
}
