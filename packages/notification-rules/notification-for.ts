/** Decides whether a run move needs a notification, without touching storage. */
import type { NotificationKind } from '#contracts/api/workspace/notifications.ts';
import type { Run } from '#contracts/handoff/run.ts';

type NotificationAudience = 'owner' | 'approvers' | 'merge-approvers';
export type Notification = { kind: NotificationKind; audience: NotificationAudience };

export function notificationFor(before: Run, after: Run): Notification | null {
  const waiting = waitingNotification(before, after);
  if (waiting) return waiting;
  if (before.state === after.state) return null;
  return stateNotification(after);
}

function waitingNotification(before: Run, after: Run): Notification | null {
  if (before.waitingFor === after.waitingFor) return null;
  if (after.waitingFor === 'plan-approval') return { kind: 'plan-approval', audience: 'approvers' };
  if (after.waitingFor === 'merge-approval')
    return { kind: 'merge-approval', audience: 'merge-approvers' };
  return null;
}

function stateNotification(after: Run): Notification | null {
  if (after.state === 'needs-input') return { kind: 'question', audience: 'owner' };
  if (after.state === 'paused') return { kind: 'paused', audience: 'owner' };
  if (after.state === 'failed') return { kind: 'failed', audience: 'owner' };
  if (after.state === 'closed') return { kind: 'done', audience: 'owner' };
  return null;
}
