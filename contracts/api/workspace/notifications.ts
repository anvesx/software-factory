/** What the bell asks the server for: a person's notifications, and marking them read. */

export type NotificationKind =
  'plan-approval' | 'merge-approval' | 'question' | 'paused' | 'failed' | 'done';

export type NotificationView = {
  /** Digits. Newer notifications have larger ids. */
  id: string;
  runId: string;
  ticketId: string;
  kind: NotificationKind;
  /** ISO 8601. */
  at: string;
  read: boolean;
};

/** `unread` stops counting at 1000. `nextBefore` is null on the last page. */
export type NotificationsView = {
  items: NotificationView[];
  unread: number;
  nextBefore: string | null;
};

export type ReadResult = { unread: number };
