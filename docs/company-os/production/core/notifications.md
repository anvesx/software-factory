# Notifications

## What it must have
- Unread count capped at 999+, newest-first list, pagination, mark-one, mark-all, and destination links.
- Opening an item must mark it read before navigation.

## Pitfalls
- Mark-all can erase a notification that arrived after the displayed page.
- Polling a hidden tab wastes requests.

## Libraries
- Repo has SWR 2.5.1 (MIT); no notification package is needed.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Scope notification reads/writes to the owner; route destinations must be server-authorized.

## Performance
- Poll every 30 s only while visible; paginate 50 rows; target unread response below 10 KB.

## Edge cases
- 0, 999, 1000, deleted destination, older-page duplicate, and offline mark-read.

## L8 checklist
- [x] DONE contract: `contracts/api/workspace/notifications.ts`.
- [x] DONE route tests: `features/notifications/routes.test.ts`.
- [x] DONE 999+ UI: `apps/web/components/notifications/Bell.tsx`.
- [ ] MISSING visibility-aware polling in `apps/web/components/notifications/useNotifications.ts`.
- [ ] MISSING browser test for mark-all race and destination navigation.
