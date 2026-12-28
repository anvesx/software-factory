/** A change may touch only the files and folders its ticket lists. */
import { isInsideAny } from '#packages/change-rules/inside.ts';
import type { GateReport } from './types.ts';

export function checkTicketPaths(changed: string[], allowedPaths: string[]): GateReport {
  const problems = changed
    .filter((file) => !isInsideAny(file, allowedPaths))
    .map((file) => `${file} is outside the ticket`);
  return { name: 'ticket paths', checked: changed.length, problems };
}
