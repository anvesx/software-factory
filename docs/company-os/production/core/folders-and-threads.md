# Folders and threads

## What it must have
- Private folders, thread creation, rename, search, and run-to-thread sync.
- A thread belongs to one user and may point at zero or one run.

## Pitfalls
- Polling both sync and folders can make a refetch loop.
- Browser-only expansion state must fail safely when storage is blocked.

## Libraries
- Repo has SWR 2.5.1 (MIT); no extra library is needed for the current list.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Scope every folder/thread query to the authenticated owner in `features/threads/routes-shared.ts`.

## Performance
- Poll at 15 s only while visible; paginate threads before a folder reaches 200 rows.

## Edge cases
- Empty folders, stale run sync, duplicate title, blocked storage, and an absent run.

## L8 checklist
- [x] DONE API contracts: `contracts/api/workspace/threads.ts`.
- [x] DONE owner-scoped routes: `features/threads/routes-*.ts`.
- [x] DONE UI and safe local state: `apps/web/components/folders/useFolders.ts`.
- [ ] MISSING Virtualized list or server pagination in `apps/web/components/folders/ThreadRows.tsx`.
- [ ] MISSING component/browser tests for rename, search, and sync.
