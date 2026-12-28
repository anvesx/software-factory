/** Where a person's notifications are kept. Every call names the person; nothing reads another's. */
import type { NotificationsView } from '../../api/workspace/notifications.ts';

export interface NotificationStore {
  /** Newest first. `before` is an id from an earlier page, or null for the first page. */
  list(userId: string, before: string | null, limit: number): Promise<NotificationsView>;
  /** False when the notification is not this person's, or does not exist. Reading twice keeps the first time. */
  markRead(userId: string, id: string): Promise<boolean>;
  /** Marks this person's unread notifications with an id up to `upTo`. Later ones stay unread. */
  markAllRead(userId: string, upTo: string): Promise<void>;
  /** Counts at most 1000. */
  unread(userId: string): Promise<number>;
}
