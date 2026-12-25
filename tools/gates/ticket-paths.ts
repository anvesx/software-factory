/** A change may touch only the files and folders its ticket lists. */
import type { GateReport } from './types.ts';

export function isInside(file: string, allowed: string): boolean {
  const folder = allowed.replace(/\/+$/, '');
  return file === folder || file.startsWith(`${folder}/`);
}

export function checkTicketPaths(changed: string[], allowedPaths: string[]): GateReport {
  const problems = changed
    .filter((file) => !allowedPaths.some((allowed) => isInside(file, allowed)))
    .map((file) => `${file} is outside the ticket`);
  return { name: 'ticket paths', checked: changed.length, problems };
}
