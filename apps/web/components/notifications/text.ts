/** Words for a notification: its title, its age, and the bell's accessible name. */
import type { NotificationKind } from '#contracts/api/workspace/notifications.ts';

const endings: Record<NotificationKind, string> = {
  'plan-approval': 'plan needs approval',
  'merge-approval': 'merge needs approval',
  question: 'has a question',
  paused: 'was paused',
  failed: 'failed',
  done: 'is done',
};

export function titleOf(kind: NotificationKind, ticketId: string) {
  return `${ticketId}: ${endings[kind]}`;
}

export function bellName(unread: number) {
  if (unread === 0) return 'Notifications';
  return `Notifications, ${unread > 999 ? '999+' : unread} unread`;
}

const units = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
] as const;
const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function ageOf(at: string, now: number) {
  const seconds = Math.round((Date.parse(at) - now) / 1000);
  const unit = units.find(([, size]) => Math.abs(seconds) >= size);
  if (!unit) return 'just now';
  return formatter.format(Math.trunc(seconds / unit[1]), unit[0]);
}
