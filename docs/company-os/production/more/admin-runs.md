# Admin runs

## What it must have
- Authorized run list, state-aware pause/resume/stop, review, and confirmation for destructive stop.
- Conflict responses must reload the row rather than claim success.

## Pitfalls
- A waiting status is not a state transition permission.
- 5-second polling continues in a hidden browser unless disabled.

## Libraries
- Repo has React/SWR/MUI (MIT); its own `Pager` handles current client paging.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Server checks actions and Origin; a requester cannot invoke controls directly.

## Performance
- One 5 s poller while visible; page 50 rows; target 500 rows without >100 ms interaction delay.

## Edge cases
- 409 moved state, double stop, 501-character note, final state, and lost connectivity.

## L8 checklist
- [x] DONE control routes: `features/controls/controls.ts`.
- [x] DONE button policy: `apps/web/components/admin/runs/buttons.ts`.
- [x] DONE stop confirmation: `apps/web/components/admin/runs/StopDialog.tsx`.
- [ ] MISSING visibility-aware polling in `apps/web/components/admin/runs/useRuns.ts`.
- [ ] MISSING browser journey for pause, resume, stop, and 409.
