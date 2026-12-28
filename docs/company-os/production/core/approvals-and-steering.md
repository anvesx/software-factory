# Approvals and steering

## What it must have
- Plan and merge approvals that submit the value currently on screen.
- Steering with clear role reasons and a refresh after a state conflict.

## Pitfalls
- Approving a refetched plan can approve a document the reviewer never saw.
- UI-only permissions are bypassable.

## Libraries
- Repo has React/SWR/MUI (MIT); native dialogs are sufficient.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Enforce `approve-plan`, `approve-merge`, and `steer` in backend routes; reject self-approval.

## Performance
- One approval POST per click with disabled controls; refresh detail after 409, target P95 under 500 ms.

## Edge cases
- Changed hash, duplicate click, requester approval, stopped run, and network retry.

## L8 checklist
- [x] DONE decision routes: `features/needs-you/routes.ts`.
- [x] DONE steering route: `features/steer/routes.ts`.
- [x] DONE action UI: `apps/web/components/chat/run/Gate.tsx`.
- [ ] MISSING browser test proving a changed plan cannot be approved.
- [ ] MISSING idempotency key for retry-safe steering POSTs.
