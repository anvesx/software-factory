# Tasks

## What it must have
- Separate runs waiting on the current person from all other visible runs.
- Each row must link to the correct thread or run review.

## Pitfalls
- `waiting` alone is not enough: a run can wait for another role.
- Reusing admin data can expose runs the user should not see.

## Libraries
- Repo has React/SWR/MUI (MIT); no task library is needed.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Return only runs the session is allowed to view; calculate “needs you” server-side.

## Performance
- Page 50 tasks server-side; poll 10 s while visible; target P95 under 300 ms.

## Edge cases
- Empty state, stale approval, run without thread, 403, and 1,000 waiting runs.

## L8 checklist
- [x] DONE view exists: `apps/web/components/tasks/Tasks.tsx`.
- [x] DONE run contract: `contracts/api/console.ts`.
- [ ] MISSING backend current-person task query; UI filters `status === 'waiting'` in `Tasks.tsx`.
- [ ] MISSING task-specific route/authorization tests.
- [ ] MISSING pagination or virtualization for task rows.
