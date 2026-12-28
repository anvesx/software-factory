## OS-6.5 List and mark read (frontend, P0)
Paths: `apps/web/components/notifications/` (`NotificationList.tsx`, `text.ts`). Library: MUI `Popover`, `List`, `ListItemButton`, `Button`, `CircularProgress`.
- Titles from `kind` and `ticketId`: "<ticket>: plan needs approval", "merge needs approval", "has a question", "was paused", "failed", "is done"; relative time by `Intl.RelativeTimeFormat`.
- Click: POST read, close, open the run's page. The route belongs to OS-4; until it exists, only mark read.
- "Mark all read" sends `upTo` = first item's id. "Older" loads with `before` (`useSWRInfinite`).
- POSTs send `Content-Type: application/json`. Revalidate after each; on failure show the error and keep the row unread.
- Ticket ids are rendered as text only, never as HTML.
Edge cases: loading, empty ("No notifications"), error with retry, narrow screen (list fits the viewport and scrolls).
Accept: keyboard opens, moves through and closes the list (Escape, focus returns to the bell); unread and read rows look different and are announced; click lowers the badge by one; mark all clears it; state survives reload.

## OS-6.6 Clear settled waits (backend, P1)
Paths: `connectors/run-store/postgres/notify.ts` and its test. Library: none.
When a run leaves `plan-approval`, `merge-approval` or `needs-input`, set `read_at` on that run's unread rows of that kind, for all recipients, in the same transaction.
Edge cases: already read rows keep their time; other runs and kinds are untouched.
Accept: after one approver approves, every approver's badge drops by one on the next poll; a `done` row stays unread.
