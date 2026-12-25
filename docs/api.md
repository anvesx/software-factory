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

## Clicks in the console

A view is a function from the state to HTML. A button carries its meaning in attributes:

| Attribute | Meaning |
|---|---|
| `data-do` | An action (`start`, `approve-plan`, ...) or `open`, `go`, `sign-in`, `sign-out`, `close-problem` |
| `data-run` | The run it acts on |
| `data-value` | Sent as `value`. For `go` it is the screen, for `sign-in` the login hint |
| `data-text` | The id of the text box whose content is sent as `text` |
