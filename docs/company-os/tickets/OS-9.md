# OS-9 Admin page: people, usage and cost, run controls, factory stop

Versions from `npm view`, all MIT: @mui/material 9.6.0, @mui/x-data-grid 9.20.0, @mui/x-charts 9.20.0, swr 2.5.1. X packages: Community only (no Pro/Premium); the free DataGrid caps a page at 100 rows.

## Rules for every ticket
- Roles are checked by the server (`ApiRoute.needs` in `services/api/routing/router.ts`). The web app only hides or disables, using `SessionView.allowed`.
- CSRF: every POST sends `content-type: application/json`, a body (at least `{}`), and `Origin` equal to the backend's configured public origin (`posts.ts`).
- Blocker (owner: OS-1): the backend origin is `http://localhost:<port>` (`up.ts`), so POSTs through the Next rewrite from :3100 get 403. OS-1 must make the public origin a setting.
- Depends on OS-2: app shell, API client in `apps/web/lib`, MUI installed. Errors are `ApiError {error}`; show that sentence. 401 goes to sign-in.
- UI tests are `*.machine.test.ts` using playwright-core against the real backend. Types are imported from `#contracts/api/*`, never copied.
- Left out, no backend data or not part of this feature: Access requests and matrix, Audit trail, cost-today and daily-cap bar, demo speed and badge, role descriptions.

## OS-9.1 Admin shell and tabs. P0. Frontend
paths: apps/web/app/admin
- Route `/admin`, MUI Tabs: Runs, People, Usage, Factory; tab kept in `?tab=`. No new API (`GET /api/session` gives `SessionView`).
- Tab visibility: People `manage-users`; Usage `see-usage`; Runs `pause` or `stop`; Factory `stop-factory`.
- Edges: no permitted tab shows "Your role does not allow this"; unknown `?tab=` opens the first permitted one; a 403 refetches the session.
- Accept: admin sees 4 tabs; approver sees only Runs; viewer sees the refusal and the page makes no admin API call.

## OS-9.2 People list, invite, change role, deactivate. P0. Frontend
paths: apps/web/app/admin/people
- `GET /api/people` -> `PeopleView {people: (User & {you: boolean})[]}`, `User {id,email,name|null,role|null,active,createdAt,lastSignInAt|null}`.
- `POST /api/people {email: string; role: Role}` -> `{ok:true}`. `POST /api/people/:id {role?: Role; active?: boolean}` -> `{ok:true}`. `Role = viewer|requester|approver|owner|admin`.
- Library: DataGrid; MUI Dialog for invite and for confirming deactivate or granting admin. Backend exists; no change.
- Security: own admin row has role and active controls disabled with the reason. Server already refuses this (403) and refuses removing the last admin (409 `LastAdmin`, rows locked).
- Performance: one request, client paging at 50; refetch after a change (no optimistic update).
- Edges: duplicate email 409; bad email 400; `role: null` shows "Waiting for access"; `name: null` shows email; refused change restores the old value; the button is disabled while sending.
- Accept: an invite appears in the list; a second invite of the same email shows the server sentence; own admin controls are disabled and a direct POST returns 403; deactivating a signed-in person makes their next request 401; a non-admin GET returns 403.

## OS-9.3 Person history drawer. P1. Frontend
paths: apps/web/app/admin/people
- `GET /api/people/:id/history` -> `HistoryView {events: {at:string; by:string; note:string}[]}`, newest first. MUI Drawer and List. Needs `manage-users`.
- Edges: empty list says "No changes recorded" (the first admin made by hand); unknown id 404.
- Accept: after invite then role change, the drawer shows both, newest first, with the admin's email and local time.

## OS-9.4 Usage and cost. P0. Frontend
paths: apps/web/app/admin/usage
- `GET /api/usage?days=7|30|90` -> `UsageView` (`contracts/api/usage.ts`: days, started, solved, notSolved, successRate|null, microsPerSolved|null, total: Cost, machineMicrosPerMonth|null, models, stages, runs). `Cost {micros,estimatedMicros,inputTokens,outputTokens,callsWithoutTokens}`. Needs `see-usage`.
- UI: range toggle (default 30), 4 stat cards, x-charts BarChart for cost by model and by stage, DataGrid of runs (client paging 50). Micros / 1e6 as USD.
- Edges: null shows "No data", never 0; unset machine cost says "Not set"; `estimatedMicros > 0` marks cost "may be too high"; `callsWithoutTokens > 0` marks tokens "too low"; `stage: null` is "Outside a run"; empty period shows an empty state.
- Performance: fetch on range change only, no polling; load charts with `next/dynamic`.
- Accept: with seeded data, totals equal the API's; `days=14` returns 400; an owner gets 403; 500 runs render with paging.

## OS-9.5 Calls of one run. P1. Frontend
paths: apps/web/app/admin/usage
- `GET /api/usage/runs/:id` -> `RunCallsView {calls: {id,stage,worker,models:string[],prompt,at:string,tookMs|null,failed|null} & Cost[]}`. Needs `see-usage`. Fetched only when a run row is opened.
- Security: prompts hold customer code and outside text. Render as plain text, never HTML or markdown; do not cache in browser storage.
- Edges: no calls; unknown run 404; long prompt collapsed to 20 lines.
- Accept: a prompt containing `<script>` shows as text; calls are oldest first.

## OS-9.6 Run controls: pause, resume, stop. P0. Frontend
paths: apps/web/app/admin/runs
- `GET /api/runs` -> `RunSummary[]`. `POST /api/runs/:id/pause|resume|stop {text?: string}` (max 500) -> `{ok:true}`. Needs `pause` (pause, resume) or `stop`, both approver and up. Backend exists.
- Buttons follow `state`: Pause only for a run state (not a side exit, not final); Resume only for `paused`; Stop for any state except closed, failed, cancelled. Stop opens a confirm dialog with an optional note.
- Library: DataGrid, three stat cards (working, waiting, paused), swr poll every 5 s, off while the tab is hidden.
- Performance: the list reads events per run on the server; keep one poller, client paging 50. Server paging is not in scope.
- Edges: 409 (moved meanwhile, double click) shows the sentence and refetches; `paused` with `waitingFor` still set shows as waiting today, so buttons use `state`, not `status`.
- Accept: pause then resume returns to the same state; a stopped run has no buttons; a requester's direct POST returns 403; a 501-character note returns 400.

## OS-9.7 Approve from the admin page. P1. Frontend
paths: apps/web/app/admin/runs
- Rows with `waitingFor` `plan-approval` or `merge-approval` get "Review". Dialog reads `GET /api/runs/:id` -> `RunDetail`.
- `POST /api/runs/:id/approve-plan {value: planHash}` (needs `approve-plan`) or `approve-merge {value: patchId}` (needs `approve-merge`) -> `{ok:true}`.
- Shows the plan (OS-5 viewer) or the diff (plain text), tests, checks and findings. Approve sends the hash or id of what is on screen, never a refetched one.
- Security: server refuses the requester or a shaper approving a merge (403), even an admin.
- Edges: 400 "changed, look again" reloads the dialog; null hash or patchId disables Approve.
- Accept: a second person approves and the run leaves waiting; the requester sees the refusal; a plan changed while open is not approved.

## OS-9.8 Factory switch: contract, storage, routes. P0. Backend
paths: contracts/api, contracts/ports/guards, connectors/factory, packages/database/migrations, features/factory, features/access, services/local/server
- `contracts/api/factory.ts`: `FactoryView = {stopped: boolean; by: string|null; at: string|null; note: string}`; `FactoryBody = {stopped: boolean; note?: string}`.
- `contracts/ports/guards/factory-switch.ts`: `FactorySwitch {read(): Promise<FactoryView>; set(stopped: boolean, by: string, note: string): Promise<FactoryView>}`; `class FactoryStopped extends Error`.
- `GET /api/factory` needs `view`; `POST /api/factory` needs new action `stop-factory` (minimum role admin, added to `ACTIONS` and `features/access`).
- Storage: next free migration number; append-only table `factory_switches(number identity, stopped, by_whom, at, note)`; newest row wins; no row means running. History trigger as in 002. Clock injected; `pg` only.
- Edges: setting the current value is a no-op returning the current view; `stopped` not boolean 400; note over 500 is 400; survives restart; a read error counts as stopped (fail closed).
- Accept: admin stops, restarts the factory, still stopped, with who and when; owner POST returns 403; wrong Origin returns 403.

Continued in [continued/OS-9.md](continued/OS-9.md).
