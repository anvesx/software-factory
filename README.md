# The factory

The factory takes a ticket and brings back a tested pull request. A person approves the plan and the merge. This is version 1. It runs on one machine.

## Set it up once

You need macOS, Node 26, pnpm, git, uv, Postgres and the Google Cloud command line, `gcloud`.

1. Install the code and the Antigravity agent. The factory makes its own database.

   ```bash
   pnpm install
   uv venv --python 3.13 .venv-antigravity
   uv pip install --python .venv-antigravity/bin/python google-antigravity==0.1.24
   ```

2. Make a Google sign-in client. Open [the Google Cloud console](https://console.cloud.google.com), then **Google Auth platform**, **Clients**, **Create client**, **Web application**. Give it this redirect address, letter for letter: `http://localhost:4310/auth/callback`. Copy the client id and the secret. Google shows the secret once.

3. Fill in the settings. Each line of the file says where its value comes from.

   ```bash
   mkdir -p .factory
   cp .env.example .factory/factory.env
   chmod 600 .factory/factory.env
   ```

4. Sign in to Google Cloud. The agents use this sign-in to reach Gemini, and the project in `GCP_PROJECT` pays for it.

   ```bash
   gcloud auth login
   ```

5. Start the factory. It prints its address, and it names any setting that is missing.

   ```bash
   pnpm factory up
   ```

6. Make yourself the first admin. Use the email of your Google account.

   ```bash
   psql factory -c "insert into users (email, role) values ('you@example.com', 'admin');"
   ```

7. Open `http://localhost:4310` and continue with Google.

## Let people in

An admin opens **Access** and invites a person by email with a role. Someone who signs in without an invitation waits there until an admin picks a role.

| Role | May also |
|---|---|
| viewer | See every run |
| requester | Connect Pulse and GitHub, start work, answer questions |
| approver | Approve a plan, send it back, pause and stop runs |
| owner | Approve a merge |
| admin | Manage people |

Each role includes the ones above it. The person who asked for the work cannot approve it, so a run needs two people.

## Connect Pulse and GitHub

Each person does this once, on the **Connectors** screen.

1. An admin presses **Create the GitHub App**. GitHub asks to confirm it.
2. Press **Sign in at GitHub**, install the App on a repository, pick that repository and press **Connect repository**.
3. Press **Connect Pulse**. Give the address and an access token, then pick the project and your own name in it.

Tokens are stored encrypted. The key is in `.factory/secrets.key`. Without that file, everyone connects again.

From then on, a card that is assigned to you in Pulse starts a run by itself, usually within ten seconds. Cards that were assigned before you connected are listed, but they do not start. When the pull request merges, the factory marks the card as done.

## Write a card

Any card with a description works. Its first word is the ticket id when it looks like `V1-100`. A card with "bug" or "fix" in its title or tags is a bug fix. Any other card is a small feature.

To limit what a run may change, end the description with a Facts section:

```markdown
## Facts

- **Ticket id:** `V1-100`
- **Kind of work:** bug-fix
- **Blocked by:** V1-098, V1-099
- **May change only:** `services/api` and `docs/issues.md`
```

- **Kind of work** is `bug-fix`, `test-backfill` or `small-feature`.
- **Blocked by** is `nothing` or ticket ids. Write the ids alone. Only the blocking card's own status counts.
- **May change only** is paths in backticks. Separate items with commas or "and".

The section may also hold `Repository`, `Blocks` and `Commit on main`, which are for people. Any other line in it, or text after it, is an error. A card that breaks these rules cannot start, and the terminal says why.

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
