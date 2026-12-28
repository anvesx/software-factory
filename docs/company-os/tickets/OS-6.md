# OS-6 Notifications

Bell immediately right of the logo, unread badge (1 to 999, then `999+`), list, mark read.
Order: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6. Ref (read only): `company-os-ui/js/shell.js` `Bell`, `store.js` `notifications`, `model.js` `badge`.

## Decisions
- A notification is a stored row, written in the same transaction as the run move. `run_events` has no `waiting_for`, so it cannot be derived later.
- Read state is `read_at` on the recipient's row, so it follows the person across devices. Nothing in browser storage.
- A move makes a row only when `state` or `waitingFor` changes. The person who made the move gets none.

| Kind | Move | Recipients (active users) |
|---|---|---|
| `plan-approval` | waitingFor becomes `plan-approval` | run owner, and role approver or higher |
| `merge-approval` | waitingFor becomes `merge-approval` | role owner or admin, except the run owner (may not approve own work) |
| `question` | state becomes `needs-input` | run owner |
| `paused` / `failed` / `done` | state becomes `paused` / `failed` / `closed` | run owner |

- No row for `slot`, `cancelled`, `pr-pending` or normal stage progress. A run with null `ownerId` reaches role recipients only.
- Left out, no backend data: access requests, connector warnings, the prototype's test notifications. No history backfill, email, push or preferences.

## OS-6.1 Contract and table (backend, P0)
Paths: `contracts/api/notifications.ts`, `contracts/ports/accounts/notifications.ts`, `packages/database/migrations/<next free number>-notifications.sql`. Library: none.
```ts
export type NotificationKind = 'plan-approval' | 'merge-approval' | 'question' | 'paused' | 'failed' | 'done';
export type NotificationView = {
  id: string; runId: string; ticketId: string; kind: NotificationKind;
  at: string; read: boolean; // at is ISO 8601
};
export type NotificationsView = { items: NotificationView[]; unread: number; nextBefore: string | null };
export type ReadResult = { unread: number };
export interface Notifications {
  list(userId: string, before: string | null, limit: number): Promise<NotificationsView>;
  markRead(userId: string, id: string): Promise<boolean>; // false: not yours or absent
  markAllRead(userId: string, upTo: string): Promise<void>;
  unread(userId: string): Promise<number>; // 0..1000
}
```
Table `notifications`: `id bigint identity pk`, `user_id text` fk users on delete cascade, `run_id text` fk runs on delete cascade, `version int`, `kind text` check (the six), `at timestamptz`, `read_at timestamptz null`. Unique `(user_id, run_id, version)`. Indexes `(user_id, id desc)` and `(user_id) where read_at is null`.
Security: no event note, ticket text or code is stored.
Accept: a fresh and an existing database both migrate; `pnpm gate` migrations rule passes; a second row with the same user, run and version is refused.

## OS-6.2 Write rows on run moves (backend, P0)
Paths: `packages/notification-rules/` (pure `notificationFor(before, after): { kind, audience } | null`), `connectors/run-store/postgres/notify.ts` and its machine test, `writes.ts` (one call in `saveRun`; 76 lines now, stay at 80 or less). Library: none.
- One `insert ... select` from `users` where `active`, `on conflict do nothing`. Exclude the user whose email equals `actor`, ignoring case.
- Performance: at most one extra statement per save, none when no kind applies.
- A failed insert rolls back the move. That is intended: no silent loss.
Edge cases: stale save writes nothing; re-saving the same wait writes nothing; plan sent back then asked again writes a new row; deactivated and role-less users get none.
Accept: each table row above has a test for its recipients; owner of the run gets no `merge-approval`; the person who paused gets no `paused`; `StaleRun` leaves the table unchanged.

## OS-6.3 Read API (backend, P0)
Paths: `connectors/notifications/postgres/`, `features/notifications/routes.ts` and tests, `services/local/server/stores.ts`, `web.ts`. Library: `pg` (present).

| Route (all `needs: 'view'`) | Input | Answer |
|---|---|---|
| `GET /api/notifications` | query `before?` (digits) | `NotificationsView`, 30 newest, id descending |
| `POST /api/notifications/:id/read` | body `{}` | `ReadResult` |
| `POST /api/notifications/read-all` | body `{ upTo: string }` | `ReadResult` |

- Security: every query filters on `me.id`; a user id is never read from the request. Another person's id answers 404, the same as a missing one. POSTs keep the router's JSON and origin checks.
- `before`, `:id`, `upTo` must match `^[1-9]\d{0,17}$`, else 400.
- Performance: `unread` counts at most 1000 rows (`limit 1000` subquery). One query for the page, with a join to `runs` for `ticketId`.
Edge cases: empty list; `nextBefore` null on the last page; marking a read row again succeeds and keeps the first `read_at`; `upTo` leaves rows that arrived after the list was loaded unread.
Accept: two users see and change only their own rows; signed out 401; 1,500 unread gives `unread: 1000`; 31 rows give 30 and a `nextBefore` that returns the last one.

## OS-6.4 Bell and badge (frontend, P0)
Needs OS-2 (creates `apps/web` and the sidebar brand row). Paths: `apps/web/components/notifications/` (`Bell.tsx`, `useNotifications.ts`), one line in the OS-2 brand component.
Libraries (registry, 2026-12-28): `@mui/material` 9.6.0 (`Badge`, `IconButton`), `@mui/icons-material` 9.6.0 (`NotificationsNoneOutlined`), `swr` 2.5.1. Use OS-2's MUI version if already pinned.
- Order in the brand row: logo, bell, "Company OS" text. This is "immediately right of the logo"; the prototype puts the text in between and is not followed.
- `<Badge badgeContent={unread} max={999} color="error">`; hidden at 0.
- `useSWR<NotificationsView>('/api/notifications', fetcher, { refreshInterval: 30_000 })`; no polling in a hidden tab (SWR default).
- Accessible name: `Notifications`, or `Notifications, N unread` (`999+` above 999).
Edge cases: first load and error show no badge; a failed refresh keeps the last count; 401 follows the app's sign-out path; the badge must not be clipped or push the title at three digits and `+`.
Accept: 0 shows no badge; 7, 999, 1000 show `7`, `999`, `999+`; the bell is the next element after the logo; a new row appears within 30 s without reload.

Continued in [continued/OS-6.md](continued/OS-6.md).
