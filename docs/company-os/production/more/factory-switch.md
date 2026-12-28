# Factory switch

## What it must have
- Read stopped state, stop/start with a reason, and fail closed if state storage fails.
- Stopping must survive restart and block new work, not merely change a button.

## Pitfalls
- A no-op state update can overwrite the original audit actor/time.
- A readable admin page does not prove workers stop accepting work.

## Libraries
- Repo has no switch library; the port and Postgres adapter are the right boundary.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Require `stop-factory`, Origin validation, a 500-character maximum note, and append-only audit data.

## Performance
- Read switch once per admission; cache at most 1 s; switch write P95 under 200 ms.

## Edge cases
- Database failure, duplicate request, restart, empty note, and concurrent start/stop.

## L8 checklist
- [x] DONE contract: `contracts/api/factory.ts`.
- [x] DONE routes: `features/factory/routes.ts`.
- [x] DONE admin dialog: `apps/web/components/admin/factory/FactoryDialog.tsx`.
- [ ] MISSING direct test that worker admission fails closed after switch read failure.
- [ ] MISSING end-to-end restart-persistence test.
