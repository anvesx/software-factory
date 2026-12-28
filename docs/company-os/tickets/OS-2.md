# OS-2: App shell, and folders that hold many threads

## Exists vs missing
- Exists: `runs` table and `RunStore` (`contracts/ports/work/run-store.ts`), `GET /api/session` (me, role, allowed), `GET /api/runs`, `/api/runs/:id`, route guard and JSON/Origin checks (`services/api/routing`), numbered migrations (`packages/database/migrations`, last is 008).
- Missing: any folder or thread table, port or route; `apps/web`. The mock keeps folders in browser memory (`company-os-ui/js/store.js`, `js/shell.js`).
- Left out (no backend or owner): the Tasks nav item and its count. The bell is OS-6, chat OS-3, trace OS-4, themes OS-8, Admin page OS-9.

## Decisions
- A thread is one person's conversation. It points to **zero or one run**. A run is shared by the customer; a thread is private to its owner. So two people may each have a thread on one run: unique `(owner_id, run_id)`. A retried ticket is a new run, so a new thread.
- A folder holds many threads and is private. Runs the person owns (including ones started by card assignment) get a thread in a folder for their repo, through an idempotent sync (OS-2.3). The run engine is not changed. An approver opens another person's run with `POST /api/threads {runId}`.
- Threads are archived, never deleted (else sync would recreate them). Folders cannot be deleted.
- Assumption: OS-1 scaffolds `apps/web` (Next, MUI, `/api` and `/auth` rewrites, sign-in redirect) and sets the factory's `origin` to the web app's origin, or every POST is refused. If `apps/web` is absent, OS-2.5 stops and reports.
- Before building, copy each ticket to `tickets/OS/OS-2.n.md` with a `paths:` line (`pnpm gate` needs it). Use the next free migration number.

## Libraries (versions from `npm view`, checked 2026-12-28)
Backend: nothing new. `zod` (installed, `4`; latest 4.6.7) for bodies and queries, `pg` for SQL.
Frontend: `next` 16.5.3, `react` 19.3.1, `@mui/material` / `@mui/icons-material` / `@mui/material-nextjs` 9.6.0, `@emotion/react` 11.14.0, `@emotion/styled` 11.14.1, `swr` 2.5.1 (`useSWRInfinite` for cursors, polling, optimistic create).

## Shared rules (every backend ticket)
- Types live in `contracts/api/threads.ts`. Every route: `needs: 'view'`; every query filters by `customer_id` and `owner_id = me.id`. Another person's or unknown id answers 404, never 403.
- Errors use `BadRequest` (400) and `NotFound` (404) from `contracts/api/http.ts`, body `{ error }`. Body schemas are strict (unknown keys: 400). `ApiRoute` has only GET and POST.
- Names and titles: trimmed, 1..80 (folder) / 1..120 (title) characters, no control characters.
- Limits per person: 100 folders, 2,000 unarchived threads made by hand; over is 400 with the limit named. Sync ignores both.
- Pages: `limit` 1..100, default 30, else 400. Keyset on `(created_at, id)`, newest first; `cursor` is opaque base64url; a bad cursor is 400.

## OS-2.1 (P0, backend) Storage
Paths: `packages/database/migrations/009-folders.sql`, `contracts/api/threads.ts`, `contracts/ports/work/folders.ts`, `connectors/folders/postgres/`.
```
folders(id text pk, customer_id text not null, owner_id text not null references users, name text not null,
  repo text null, created_at timestamptz not null, unique(id, owner_id), unique(customer_id, owner_id, repo))
  unique index (customer_id, owner_id, lower(name))
threads(id text pk, customer_id text not null, owner_id text not null, folder_id text not null,
  run_id text null references runs, title text not null, created_at timestamptz not null, archived_at timestamptz null,
  foreign key (folder_id, owner_id) references folders(id, owner_id), unique(customer_id, owner_id, run_id))
  index (folder_id, created_at desc, id desc) where archived_at is null
  index (customer_id, owner_id, created_at desc, id desc) where archived_at is null
```
```ts
export type Folder = { id: string; name: string; repo: string | null; threadCount: number; createdAt: string };
export type ThreadSummary = { id: string; folderId: string; title: string; runId: string | null;
  status: RunStatus | null; createdAt: string };   // RunStatus from ./console.ts
export type FoldersView = { folders: Folder[] };
export type ThreadPage = { threads: ThreadSummary[]; next: string | null };
export type ThreadView = { thread: ThreadSummary; folderName: string };
export type NewFolder = { name: string };
export type NewThread = { folderId?: string; runId?: string; title?: string };
export type SyncResult = { added: number; more: boolean };
export type FolderChange = { name: string };
export type ThreadChange = { title?: string; folderId?: string; archived?: boolean }; // at least one
```
The port offers only owner-scoped methods (each takes `{customerId, ownerId}`). Ids and clock are passed in.
Accept (`*.machine.test.ts`): the database refuses a thread in another owner's folder; refuses a second thread for the same owner and run; two folders `Ops`/`ops` are refused; three pages of 2 over 5 threads with equal timestamps return each once; `threadCount` skips archived.

## OS-2.2 (P0, backend) Folder and thread routes
Paths: `features/threads/`, `packages/run-status/`, `features/runs/view/summary.ts`, `services/local/server/web.ts`, `services/local/server/stores.ts`.

| Route | Request | Response |
|---|---|---|
| `GET /api/folders` | none | `FoldersView`, oldest first |
| `POST /api/folders` | `NewFolder` | `Folder` |
| `GET /api/folders/:id/threads` | `?cursor&limit` | `ThreadPage` |
| `GET /api/threads` | `?q&cursor&limit` | `ThreadPage` |
| `GET /api/threads/:id` | none | `ThreadView` |
| `POST /api/threads` | `NewThread` | `ThreadView` |

- `status` comes from the run's `state` and `waitingFor` only. Move `statusOf` from `summary.ts` to `packages/run-status/` and import it in both places (a feature must not import another feature). No ticket (Pulse) calls on any read.
- `POST /api/threads`: without `runId`, `folderId` is required and title defaults to `New thread`. With `runId`, the run must be this customer's (else 404); return the existing thread if there is one (unarchive it), else create it in `folderId` or the repo folder, titled with `title` or the ticket id.
- `q`: up to 100 characters, case-insensitive match on title, ticket id or folder name; `%` and `_` are literal; SQL parameters only.
- Edges: duplicate folder name 400; both `folderId` and `runId` missing 400; archived thread is still readable by id.
Accept: B gets 404 for A's folder and thread, and B's list and search never show them; a viewer can create a folder; signed out is 401; calling `POST /api/threads {runId}` twice gives one thread; `q=%` matches only a literal `%`; folder 101 is refused.

Continued in [continued/OS-2.md](continued/OS-2.md).
