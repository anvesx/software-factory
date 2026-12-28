# The web app's API

Each route is an `ApiRoute` (`contracts/api/http.ts`). The web server checks sign-in and `needs` first.

| Method and path | Needs | Answer | Written in |
|---|---|---|---|
| `GET /api/session` | nobody signed in is fine | `{ me, allowed, signInAs }` | `apps/server/api` |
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

## How the web app uses these calls

`apps/web` is a separate Next.js app. It rewrites `/api/*` and `/auth/*` to the backend, so the browser sees one
origin. `apps/web/lib` holds the calls, and `apps/web/components` draws what they return. A refusal shows the
server's own sentence.
