/** Fetch project and person names from Pulse, validating they exist. */
import { BadRequest } from '#contracts/api/http.ts';
import type { PulseAccount } from '#contracts/ports/accounts/pulse-account.ts';

export async function fetchPulseNames(
  pulse: PulseAccount,
  url: string,
  token: string,
  projectId: string,
  personId: string,
): Promise<{ projectName: string; personName: string }> {
  const project = (await pulse.projects({ url, token })).find((p) => p.id === projectId);
  if (!project) throw new BadRequest('Select a project from the list.');
  const person = (await pulse.people({ url, token }, projectId)).find((p) => p.id === personId);
  if (!person) throw new BadRequest('Select a person from the list.');
  return { projectName: project.name, personName: person.name };
}
