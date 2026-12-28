# Company OS: build brief

Goal: replace the factory console with the Company OS design, as two separate apps, production ready.

- Design and behaviour reference (read only): `/Users/rachitsrivastava/Developer/devx/devx-factory/company-os-ui/` (Preact, mock data).
- Frontend: `apps/web`, Next.js (App Router, TypeScript) with Material UI. No business rules in it. It reaches the backend only through `/api/*` and `/auth/*`, rewritten to the backend so cookies stay same-origin.
- Backend: the existing factory (`services/api`, `services/local`, `features/*`). New behaviour goes in new `features/<name>` folders behind ports in `contracts/`. It must run without serving any console files.
- Use a maintained library before writing code. Name the library in the ticket, with its version checked in the registry, not from memory.
- Repo rules that still hold: `docs/working-rules.md` (80 lines a file, 10 files a folder, Stepdown Rule, tests that fail when behaviour breaks). This brief allows new dependencies and new contracts.
- No mock data in the product. Where the backend has no data for a part of the design, the ticket either adds the data or says the part is left out.

## Features

| Id | Feature | Backend today |
|---|---|---|
| OS-1 | Google sign-in, session, logout | `services/api/sign-in`, login connectors |
| OS-2 | App shell, folders with many threads | none for folders or threads |
| OS-3 | Chat: composer, messages, streaming, steering | `features/steer`, `features/plan-talk` ask |
| OS-4 | Trace: stage cards (closed by default), progress bar, time left, input, context, output | `features/runs` run detail |
| OS-5 | Plan viewer (markdown), highlight comments stacked on the composer, sent together | `features/plan-talk` |
| OS-6 | Notifications: bell beside the logo, count up to 999+ | none |
| OS-7 | Connectors directory and detail | `features/connections` (Pulse, GitHub) |
| OS-8 | Settings: appearance, profile | none |
| OS-9 | Admin: people, usage, run controls, factory stop | `features/people`, `features/usage`, `features/controls` |
