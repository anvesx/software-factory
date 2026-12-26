# Review guide

For a developer who has not seen this code. You can check it without asking the author.

## Reading order

1. [States](../contracts/run-states/states.ts) and [moves](../contracts/run-states/moves.ts): the sixteen states and the allowed moves.
2. [The step contract](../contracts/handoff/step.ts): what a step gets and what it may answer.
3. [The step runner](../services/step-runner/step-runner.ts): the loop that runs one step and moves the run.
4. [The fifteen steps](../steps), in number order. Each has one main file.
5. [The web server](../services/api/server.ts), then [the features](../features): what a person can do.
6. [The console](../apps/console/shell/mount.ts): how the console draws its views.

## From rule to code to test

| Rule | Code | Test |
|---|---|---|
| Only allowed moves happen | [moves](../contracts/run-states/moves.ts) | [moves test](../contracts/run-states/moves.test.ts) |
| A builder cannot reach the internet or another run | [local lock](../connectors/sandbox/local-lock) | [files](../connectors/sandbox/local-lock/files.machine.test.ts), [network](../connectors/sandbox/local-lock/network.machine.test.ts) |
| An approval cannot be forged | [signer](../connectors/signer/local-key), [proofs](../packages/proofs/proofs.ts) | [proofs test](../packages/proofs/proofs.test.ts) |
| The person who asked cannot approve | [approvals](../features/needs-you/decisions.ts) | [plan](../features/needs-you/plan.test.ts), [merge](../features/needs-you/merge-answer.test.ts) |
| A wrong fix never becomes a pull request | [verify](../steps/11-verify/verify.ts) | [planted wrong fixes](../evals/planted-bugs/cases.ts) |
| Main moves only with an approval for this change | [merge](../steps/14-merge/merge.ts) | [merge test](../steps/14-merge/merge.test.ts), [moved main](../steps/14-merge/moved-main.test.ts) |

## What each check proves, and what it misses

| Command | Proves | Misses |
|---|---|---|
| `pnpm gate --room` | File size, folder rules, types, lint, all tests that need no machine | The database, ports and the real lock |
| `pnpm gate` | The same, and those three | Real agents |
| `node evals/planted-bugs/run.ts` | Five wrong changes are stopped, each by the named check. One right change gets through | Wrong changes nobody thought of |

## Risky spots

- [The local lock](../connectors/sandbox/local-lock/profile.ts): the order of its rules decides what a builder can read.
- [Verify](../steps/11-verify): it runs code that an agent wrote. The builder can change what the test runner prints, so a lying runner is the attack to think about.
- [Move onto main](../steps/14-merge/move-onto-main.ts): it replays a change on a newer main and keeps its approval.
- [The web server](../services/api): sign-in, sessions and the origin check.

## Check one rule yourself

1. Pick a row in the rule table and open its code.
2. Run its test with `node --test <file>`.
3. Break the code on purpose, for example by returning early.
4. Run the test again. It must fail. Then undo your change.
