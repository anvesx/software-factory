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

## Take tickets from Pulse

Tickets come from the files in `tickets/` until you connect a Pulse board. To connect one, make the file `.factory/tickets.env`. Git ignores that folder, and a locked room cannot read it.

```bash
PULSE_URL=https://uat.pulse.devxlabs.ai
PULSE_TOKEN=<a Pulse access token>
PULSE_PROJECT=<the project id>
PULSE_PEOPLE=<a Pulse user id>=owner@factory.local
```

`PULSE_PEOPLE` lists who may ask for work, because Pulse does not send emails with its cards. Separate two people with a comma. A card made by anyone else is stopped at the first step.

When a pull request merges, the factory marks the card as done on that board. So try it on the test site first.

The card's title starts with the ticket id, and its description ends with a Facts section:

```markdown
## Facts

- **Ticket id:** `V1-100`
- **Kind of work:** bug-fix
- **Blocked by:** V1-098, V1-099
- **May change only:** `services/api` and `docs/issues.md`
```

The kind of work is `bug-fix`, `test-backfill` or `small-feature`. "Blocked by" is `nothing` or ticket ids. An id may carry its title when `(done)` or `(open)` closes it, as in `V1-098 Read tickets (done)`. That title starts with a capital letter and holds no digits, since a digit could be a second ticket. With any other title, write the id alone. Only the blocking card's own status counts. "May change only" is backticked paths. Separate items with commas or "and", and add no other words. The section may also hold `Repository`, `Blocks` and `Commit on main`, which are for people. Any other line in it, or text after it, is an error. A card that does not follow this is left out of the ticket list and cannot start. The terminal names it and says why.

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
