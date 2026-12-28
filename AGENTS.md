# Factory: where everything is

The factory takes a ticket and brings back a tested pull request. A person approves the plan and the merge.

| You want to | Go to |
|---|---|
| Start the factory | `README.md` |
| Review the code | `docs/REVIEW-GUIDE.md` |
| Know why it is built this way | `docs/decisions.md` |
| Know the rules for a change | `docs/working-rules.md` |
| See the sixteen states and which step runs in each | `docs/stages.md` |
| Know what to build | `tickets/<id>.md` |
| See the shapes and ports everything agrees on | `contracts/` |
| See what went wrong before | `docs/issues.md`, `learning/log.md` |

## Folders

| Folder | Holds | May import |
|---|---|---|
| `contracts` | Types and ports, no behaviour beyond the state moves | nothing |
| `packages` | Small shared code | `contracts`, `packages` |
| `connectors` | One outside system each, behind a port | `contracts`, `packages` |
| `steps` | One piece of a run's work each | `contracts`, `packages` |
| `features` | One thing a person can do each | `contracts`, `packages` |
| `services` | Running programs. They join the folders above | anything |
| `apps` | The two programs people run: `web` (screens) and `server` (backend) | anything |
| `evals` | Planted wrong fixes that the factory must stop | anything |
| `infra` | Google Cloud, as Terraform | nothing |
| `tools` | The gate | nothing |
| `config` | Settings for the checks: imports, copies, secrets, database changes, mutation and Sonar | nothing |

One step never imports another step. The same holds for features and connectors.

## The rule that is never broken

The Stepdown Rule: a function names its steps, and each step sits directly below it. See `docs/working-rules.md`.

## The one command

`pnpm gate <ticket id>` checks file size, folder size, the Stepdown Rule, imports, ticket paths, types, lint, unused code, copied code, database changes and tests.
For one folder while you work: `pnpm shape <folder>`.
