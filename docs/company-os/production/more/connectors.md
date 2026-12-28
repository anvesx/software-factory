# Connectors

## What it must have
- Directory and detail pages for only real Pulse and GitHub integrations.
- Connect, test, alter, remove, and show exact read/write scope.

## Pitfalls
- Listing mock catalog products as connectable creates a false capability claim.
- OAuth callback targets and public origin must agree.

## Libraries
- Repo has React/SWR/MUI (MIT); provider APIs are behind existing ports.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Never put tokens in URLs or storage; validate callback state; prevent open redirects.

## Performance
- One shared connections fetch; 15 s polling only on detail screens; provider test timeout 15 s.

## Edge cases
- Expired GitHub grant, malformed Pulse URL, removed repo, 403 role, and provider timeout.

## L8 checklist
- [x] DONE API contract: `contracts/api/connections.ts`.
- [x] DONE backend routes/tests: `features/connections/routes.ts`, `features/connections/state.test.ts`.
- [x] DONE exact two-item catalog: `apps/web/components/connectors/catalog.ts`.
- [ ] MISSING browser OAuth callback and provider-timeout tests.
- [ ] MISSING verified external maintenance/licence inventory for providers.
