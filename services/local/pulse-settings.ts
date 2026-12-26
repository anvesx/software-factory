/** Reads the Pulse board to take tickets from. With no Pulse setting, tickets come from files. */
import type { PulseOptions } from '#connectors/ticket-source/pulse/pulse-tickets.ts';

const NAMES = ['PULSE_URL', 'PULSE_TOKEN', 'PULSE_PROJECT', 'PULSE_PEOPLE'] as const;

/** `PULSE_PEOPLE` lists who may ask for work: `pulse-user-id=email, pulse-user-id=email`. */
function peopleIn(text: string): Record<string, string> {
  const pairs = text.split(',').map((pair) => pair.split('=').map((part) => part.trim()));
  if (!pairs.every((pair) => pair.length === 2 && pair.every(Boolean))) {
    throw new Error('PULSE_PEOPLE must look like pulse-user-id=email, pulse-user-id=email');
  }
  return Object.fromEntries(pairs);
}

export function pulseSettings(env: NodeJS.ProcessEnv): PulseOptions | undefined {
  if (NAMES.every((name) => !env[name]?.trim())) return undefined;
  const [url, token, projectId, people] = NAMES.map((name) => {
    const value = env[name]?.trim();
    if (!value) throw new Error(`Pulse is only partly set up: ${name} is missing`);
    return value;
  }) as [string, string, string, string];
  if (!url.startsWith('https://')) throw new Error('PULSE_URL must start with https://');
  return { url: url.replace(/\/+$/, ''), token, projectId, people: peopleIn(people) };
}
