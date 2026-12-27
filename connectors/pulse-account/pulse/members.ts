/** Extracts the member id and name from one of three accepted shapes. */
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';

const BAD_READ = 'Pulse sent an answer the factory cannot read';

export function normalizeMember(member: unknown): { id: string; name: string } {
  const m = member as {
    id?: string;
    name?: string;
    user?: { id?: string; name?: string };
    userId?: string;
  } | null;
  if (!m || typeof m !== 'object') throw new PulseRefused(BAD_READ);
  if (typeof m.id === 'string' && typeof m.name === 'string') return { id: m.id, name: m.name };
  if (m.user && typeof m.user.id === 'string' && typeof m.user.name === 'string') {
    return { id: m.user.id, name: m.user.name };
  }
  if (typeof m.userId === 'string' && typeof m.name === 'string')
    return { id: m.userId, name: m.name };
  throw new PulseRefused(BAD_READ);
}
