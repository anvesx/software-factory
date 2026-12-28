## OS-2.3 (P0, backend) Sync my runs into threads
Paths: `features/threads/`, `services/local/server/web.ts`.
- `POST /api/threads/sync`, request `{}`, response `SyncResult`.
- For runs with `ownerId === me.id` and no thread row (archived counts): get or create the folder by `repo` (name = repo; if a hand-made folder has that name, adopt it by setting its `repo`), insert the thread. At most 50 per call, newest first; `more` says call again.
- Title is the ticket title, from a `titleOf(userId, ticketId): Promise<string | null>` dependency that `web.ts` builds with `ticketsOf` from `features/runs/list.ts` (`features/threads` does not import it). Null or a failure: the ticket id. Cut to 120.
- Edges: two calls at once make no duplicates (`on conflict do nothing`); null-owner runs are ignored; a renamed repo folder is reused.
Accept: each edge above as a test; second call returns `{added: 0, more: false}`; 60 runs give 50 then 10; a failing ticket source still adds threads.

## OS-2.4 (P1, backend) Rename, move, archive
Paths: `features/threads/`, `connectors/folders/postgres/`, `services/local/server/web.ts`.
- `POST /api/folders/:id` `FolderChange` -> `Folder`. `POST /api/threads/:id` `ThreadChange` -> `ThreadView`.
- Move only into own folder (else 404). Empty body 400. Same value again succeeds.
Accept: B cannot change A's rows; archive drops the thread from lists and count and sync does not bring it back; a duplicate name is 400 and nothing changes.

## OS-2.5 (P0, frontend) Shell: header and sidebar
Paths: `apps/web/app/(shell)/`, `apps/web/components/shell/`, `apps/web/package.json`, `pnpm-lock.yaml`.
- Reference `js/shell.js`, `css/os.css`, `css/google.css`: sidebar 280px (256px from 861 to 1100px), logo and "Company OS", an empty slot for the bell, nav (Chat; Admin only if `allowed` has `manage-users`), footer with name, role and settings link. At 860px and below a menu button opens an MUI `Drawer`; choosing an item or Escape closes it. The thread title bar is the header (title; action slot for OS-3/4/5).
- Data: `GET /api/session` only; no role logic beyond `allowed`. 401 goes to sign-in; `me: null` shows "waiting for a role". Route files: `(shell)/layout.tsx`, `(shell)/t/[threadId]/page.tsx`.
Accept (Playwright, installed `playwright-core`, against a real local backend): Admin is hidden for a viewer and shown for an admin; at 375px the drawer is closed, opens, and closes on selection with no horizontal scroll; every icon button has an accessible name.

## OS-2.6 (P0, frontend) Folders and threads in the sidebar
Paths: `apps/web/components/folders/`, `apps/web/lib/threads.ts`, `apps/web/components/shell/`.
- On load: `POST /api/threads/sync` (repeat while `more`), then folders; refetch every 15s while the tab is visible. A folder loads its threads when opened, "Show more" follows `next`. Open state in `localStorage` (works if blocked).
- Each folder: name, count, new-thread button (disabled while saving); "New folder" button with a dialog. Thread row: status dot (with text for screen readers), one-line title, selected state; click goes to `/t/:id`.
- Search box: 250ms delay, uses `?q=`, flat results, `No thread matches "..."`. Show loading, empty ("No folders yet") and error with retry. Titles render as text only.
Accept: create a folder and a thread, reload, both remain; a synced run shows with its status; 45 threads show 30 then 45; a server 400 message is shown in the dialog; unknown `/t/:id` shows "Thread not found".

## OS-2.7 (P1, frontend) Menus and command palette
Paths: `apps/web/components/folders/`, `apps/web/components/palette/`, `apps/web/components/shell/`.
- Row menu: rename, move to folder, archive (with Undo). Palette on Ctrl/Cmd+K using MUI `Dialog` + `Autocomplete`: nav items and `GET /api/threads?q=`, first 8, Enter opens.
Accept: each action survives reload; Undo restores; the palette works with the keyboard only.
