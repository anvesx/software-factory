# The factory

The factory takes a ticket and brings back a tested pull request. A person approves the plan and the merge. This is version 1. It runs on one machine.

## Run it

You need Node 26, pnpm, git and Postgres on this machine.

```bash
pnpm install
pnpm factory remote
pnpm factory up
```

The second command copies this repo into a local remote that the factory pushes to. The third starts everything and prints the address.

## What happens to a ticket

```mermaid
flowchart LR
  T[Ticket] --> I[Screen, check, size, queue]
  I --> P[Diagnose, plan, write tests]
  P --> A{Person approves the plan}
  A --> B[Build]
  B --> V[Verify]
  V -- fails --> B
  V --> R[Pull request and review]
  R -- blocked --> B
  R --> M{Person approves the merge}
  M --> W[Merge, then watch main]
```

## Where to go next

| You want to | Read |
|---|---|
| Find your way in the folders | [the folder map](AGENTS.md) |
| Check the code yourself | [the review guide](docs/REVIEW-GUIDE.md) |
| Know why it is built this way | [decisions](docs/decisions.md) |
| See what went wrong | [issues](docs/issues.md) |
| Run it on Google Cloud later | [the cloud notes](infra/README.md) |
