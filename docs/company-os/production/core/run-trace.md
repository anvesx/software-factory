# Run trace

## What it must have
- Collapsible stages, status, elapsed time, facts, calls, and a truthful progress indicator.
- Show stale or unavailable data as an error, never as completed work.

## Pitfalls
- A stale `now` timestamp makes elapsed time drift.
- Out-of-order polling must not overwrite a newer trace.

## Libraries
- Repo has React/SWR/MUI (MIT); no trace package is required.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Treat prompts and tool output as plain text; authorize every trace endpoint server-side.

## Performance
- Poll working runs every 2 s, waiting/paused every 10 s, terminal runs never; aim under 50 KB/response.

## Edge cases
- No events, unknown stage, paused waiting run, clock skew, and retry after 500.

## L8 checklist
- [x] DONE trace contract: `contracts/api/trace.ts`.
- [x] DONE trace projection tests: `features/runs/trace/calls.test.ts`.
- [x] DONE version-aware client comparison: `apps/web/components/trace/useTrace.ts`.
- [ ] MISSING contract test proving out-of-order HTTP replies cannot regress UI.
- [ ] MISSING browser hit-test/screenshot test of collapsed and expanded trace.
