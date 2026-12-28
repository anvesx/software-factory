# Admin people

## What it must have
- List, invite, role change, deactivate, and person history with server-protected invariants.
- Disable self-change controls and explain the reason.

## Pitfalls
- A client-side disabled field does not protect the last admin.
- Optimistic role changes can lie after a rejected POST.

## Libraries
- Repo has React/SWR/MUI (MIT); custom table is already used.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Backend rejects self-change and last-admin removal; never expose hidden history to non-admins.

## Performance
- Page 50 people; debounce search to 150 ms; target P95 under 300 ms for 500 people.

## Edge cases
- Duplicate email, null name/role, inactive user, last admin, and a history-less manual user.

## L8 checklist
- [x] DONE validation: `features/people/read-body.ts`.
- [x] DONE routes/tests: `features/people/routes.ts`, `features/people/routes.test.ts`.
- [x] DONE UI actions: `apps/web/components/admin/people/usePeopleActions.ts`.
- [ ] MISSING server pagination/search route for people.
- [ ] MISSING browser test of last-admin and self-change refusals.
