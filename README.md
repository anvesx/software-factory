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

5. Set `PUBLIC_ORIGIN=http://localhost:4310` in `.factory/factory.env`. That is the address of the web app, which is the one people open.
6. Start the backend. It names any setting that is missing.

   ```bash
   pnpm factory up
   ```

7. In a second terminal, start the web app (`apps/web`, Next.js with Material UI; the backend is its own app, `apps/server`, started with `pnpm backend`). It passes `/api` and `/auth` on to the backend at `http://localhost:4312`; set `BACKEND_URL` if yours is elsewhere.

   ```bash
   pnpm --dir apps/web install
   pnpm --dir apps/web dev
   ```

8. Make yourself the first admin. Use the email of your Google account.

   ```bash
   psql factory -c "insert into users (email, role) values ('you@example.com', 'admin');"
   ```
9. Open `http://localhost:4310` and continue with Google.
10. [Invite people and connect Pulse and GitHub](docs/people.md). Then assign a card to yourself in Pulse, and its run starts.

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
| Write a card the factory can use | [cards](docs/cards.md) |
| Find your way in the folders | [the folder map](AGENTS.md) |
| Check the code yourself | [the review guide](docs/REVIEW-GUIDE.md) |
| Know why it is built this way | [decisions](docs/decisions.md) |
| See what went wrong | [issues](docs/issues.md) |
| Run it on Google Cloud later | [the cloud notes](infra/README.md) |
