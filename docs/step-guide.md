# How to write a step

A step is a folder in `steps/`. It exports one function that takes its outside systems and returns a `Step`:

```ts
export function planStep(deps: { agent: Agent; workDir: string }): Step {
  return async ({ run, ticket, repo, evidence }) => { ... };
}
```

- The step reads evidence, does one job, adds evidence, and returns a `StepResult`.
- It never moves the run. The step runner does that from the answer.
- It never imports another step. What two steps share lives in `packages/`.
- It can run twice, because a crash may repeat it. The second run must give the same answer.
- If evidence it needs is missing, it throws an `Error` that names the kind. It never guesses.

## Rooms

A room is a private copy of the repo. Open one with `GitRoom.open(home, repo.remoteUrl)`.

| Room | Home folder | Made by | Used by |
|---|---|---|---|
| read | `<workDir>/<run id>/read` | `05-diagnose` | 05, 06, 07 |
| build | `<workDir>/<run id>/build` | `09-begin` | 09, 10, 11, 12, 13, 14 |
| verify | `<workDir>/<run id>/verify` | `11-verify`, new each time | 11 |
| push | `<workDir>/<run id>/push` | `12-open-pr`, new each time | 12 |
| watch | `<workDir>/<run id>/watch` | `15-watch`, new each time | 15 |

The build room's `HEAD` is always a commit that keeps the change rules. A bad edit is never committed.

## Agents

- `askJson(agent, task, check)` asks, reads JSON from the answer, checks it, and retries once with the reason.
- Ticket text goes into a prompt only through `ticketText(ticket)`. Other outside text goes through `outsideText`.
- The prompt states the one job, the exact JSON to return, and what is out of scope.
- An agent's word proves nothing. Code checks every path, name and result it returns.

## Tests as evidence

`TestSet.names` are exact test names. `runTests` reports each as `passed`, `failed` or `not-run`.
On today's code every new test runs, at least one fails on an assertion, and none crashes.
A test of what must stay the same passes. The visible and hidden sets each follow this rule.
Where today's code throws, a test wraps the call in `assert.doesNotReject` with an `async` function, or
in `assert.doesNotThrow`, so that the throw is a failed assertion and not a crash.
The repo's `lintFiles` must accept the new test files, and for `bug-fix` and `test-backfill` its
`typeCheck` must pass too; a `small-feature` test may name what does not exist yet.
`test-backfill` tests must all pass on today's code.
For `test-backfill` tickets the `hidden-tests` record holds broken copies of source files instead of tests.
The new tests must fail against those copies. That proves they can fail at all.

## Commands

Repo commands run only through `runInRoom` or `runTests`: no network, writes only in the room.

`packages/run-rooms` opens every room: `openRunRoom`, `freshRunRoom`, `setUpRoom`, `startBuild`.
In the build room, `BASE_REF` names the parent commit the change is built on.

## Proof

Never read a signed record by hand. `packages/proofs` checks the signature, the run and the match:
`approvedPlan`, `verifiedPatch` and `approvedMerge` each return the record or null.
