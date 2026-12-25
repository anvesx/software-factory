# The sixteen states

A run is always in one state. The step in that row does its work, then the run moves to the next row.
Only the step runner moves a run. The list lives in `contracts/run-states/states.ts`.

| # | State | Step that runs here | Goes back to | Shown in the console as |
|---|---|---|---|---|
| 1 | Received | `01-screen` | | Intake |
| 2 | Screened | `02-check` | | Intake |
| 3 | Checked | `03-size` | | Intake |
| 4 | Sized | `04-queue` | | Intake |
| 5 | Queued | `05-diagnose` | | Spec |
| 6 | Diagnosed | `06-plan` | | Plan |
| 7 | Planned | `07-specify` | | Spec |
| 8 | Specified | `08-approve` waits for a person | Diagnosed, Planned | Approve plan |
| 9 | Approved | `09-begin` | | Build |
| 10 | Building | `10-build` | | Build |
| 11 | Verifying | `11-verify` | Building | Verify |
| 12 | PR open | `12-open-pr` | Building | Review |
| 13 | In review | `13-review`, then waits for a person | Building | Review, Approve merge |
| 14 | Merging | `14-merge` | Building, Verifying | Merge |
| 15 | Trial | `15-watch` | | Watch |
| 16 | Closed | none, the run is over | | Done |

Side exits: Needs input, Paused, PR pending, Failed, Cancelled. A run returns from a side exit only to the state it left.

## Two decisions

- **Step folders follow the states.** The roadmap listed seventeen folders. The map has sixteen states, so there is one folder per state that does work.
- **The console keeps its ten stages.** `features/runs` turns a state into a console stage. The console never sees raw states it does not know.
