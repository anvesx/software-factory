# The console's API

Each route is an `ApiRoute` (`contracts/api/http.ts`). The web server checks sign-in and `needs` first.

| Method and path | Needs | Answer | Written in |
|---|---|---|---|
| `GET /api/session` | nobody signed in is fine | `{ me, allowed, signInAs }` | `services/api` |
| `GET /api/tickets` | view | `Ticket[]` | `features/runs` |
| `GET /api/runs` | view | `RunSummary[]` | `features/runs` |
| `GET /api/runs/:id` | view | `RunDetail` | `features/runs` |
| `POST /api/runs` | start | the new `RunSummary` | `features/runs` |
| `POST /api/runs/:id/answer` | answer | `{ ok: true }` | `features/needs-you` |
| `POST /api/runs/:id/send-back` | send-back | `{ ok: true }` | `features/needs-you` |
| `POST /api/runs/:id/approve-plan` | approve-plan | `{ ok: true }` | `features/needs-you` |
| `POST /api/runs/:id/approve-merge` | approve-merge | `{ ok: true }` | `features/needs-you` |
| `POST /api/runs/:id/pause`, `/resume` | pause | `{ ok: true }` | `features/controls` |
| `POST /api/runs/:id/stop` | stop | `{ ok: true }` | `features/controls` |

Every POST body is `{ "value"?: string, "text"?: string }`. `value` is a ticket id, a plan hash or a patch id.
`text` is what the person typed. A refusal is `{ "error": "one plain sentence" }` with 400, 401, 403, 404 or 409.
`StaleRun`, `RunExists` and `IllegalMove` become 409: someone else acted first.

## How the console uses these calls

The screens in `apps/console` are the designer's own files, byte for byte. `tools/gates/exact-files.ts`
holds a fingerprint of each one, so an edit fails the gate. The files in `apps/console/wire` connect them
to this API. Nothing else in that folder talks to the server.

| File in `apps/console/wire` | Job |
|---|---|
| `start.ts` | Reads the session, then starts the screens, then asks for news every 2 seconds |
| `refresh.ts`, `runs.ts` | Turn tickets and runs from the server into the shape the screens draw |
| `run-actions.ts`, `other-actions.ts` | Send one call for each button. Success is shown only after the server says so |
| `refusal.ts` | Shows the server's own sentence when it says no |
| `rules-*.ts`, `words.ts` | Say "no data" where version 1 has none |
