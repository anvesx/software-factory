/** Refuses a ticket that is too big or names no usable folder, so no agent is spent on it. */
import type { Step } from '#contracts/handoff/step.ts';
import { isInsideAny } from '#packages/change-rules/inside.ts';

/** True for the repo root and for anything that can point outside the repo. */
function isUnusable(path: string): boolean {
  const parts = path.split('/');
  const namesNothing = parts.every((part) => part === '' || part === '.');
  return namesNothing || path.startsWith('/') || parts.includes('..');
}

export function sizeStep(deps: { maxFiles: number; maxAttempts: number }): Step {
  return async ({ evidence, repo, ticket }) => {
    const paths = ticket.allowedPaths;
    if (!paths.length) return { kind: 'failed', reason: 'add a paths line to the ticket' };
    if (paths.some(isUnusable)) {
      return { kind: 'failed', reason: 'ticket paths must be relative and cannot contain ..' };
    }
    if (paths.every((path) => isInsideAny(path, repo.protectedPaths))) {
      return { kind: 'failed', reason: 'ticket paths name only protected files' };
    }
    if (paths.length > deps.maxFiles) return { kind: 'failed', reason: 'split this ticket' };
    if (!(await evidence.latest('size'))) {
      await evidence.add('size', { filesExpected: paths.length, maxAttempts: deps.maxAttempts });
    }
    return { kind: 'done', note: 'ticket size is within the limit' };
  };
}
