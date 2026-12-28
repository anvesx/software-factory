# OS-3 Chat: composer, messages, live updates, steering

## Exists
- `POST /api/runs/:id/steer {text} -> {ok}` (`features/steer`, approver, 1-4000 chars, run not over). The builder reads notes live (`steps/10-build/notes.ts`); `steer-read` records which.
- Plan questions: `POST /api/runs/:id/plan/ask` (`features/plan-talk`), answered by `services/plan-talk/answerer.ts`.
- `POST /api/runs/:id/answer {text}` (`features/needs-you`) answers a run in `needs-input`.
- UI reference: `company-os-ui/js/chat.js` (`Chat`, `Message`, `Composer`, `Pending`), `css/app.css` lines 91-112 and 171-188.

## Missing
Threads (OS-2), stored messages, a thread timeline, agent answers in a thread, the `apps/web` app (only a `package.json` so far), any push channel (the router sends one JSON answer per request).

## Left out
- Token-by-token streaming: `Agent.ask` returns the whole answer. "Live" means new messages appear without reload.
- Agent chat in a thread with no run, and starting a run from a message: no backend. Messages are saved, and the screen says no agent replies.
- "Tell <agent name>": notes reach the builder, not the current stage's agent. Attachments, mic, suggestions, typing animation.
- Trace (OS-4), plan comments themselves (OS-5), pause/stop/take over and approve cards (owner to assign: OS-4 or OS-9).

## Fits with OS-2 and OS-5
- OS-2: threads are private to their owner, at most one per owner and run. OS-3 reads them only through its owner-scoped port `{customerId, ownerId}`; an unknown or foreign id is 404. OS-3 also needs a lookup by `(ownerId, runId)`. The `apps/web` shell and routes are OS-1/OS-2's.
- OS-5: its `pending` slot plugs into 3.6. With no drafts, its "composer posts `/plan/ask`" line must become the 3.3 send (mode `question`), or the question is not stored in the thread. OS-5's ticket owner to confirm.

## Shared types (`contracts/api/chat.ts`)
```ts
export type ChatMode = 'steer' | 'question' | 'answer' | 'saved';
export type ChatMessage = { id: string; seq: number; from: 'person'|'agent'; author: string|null;
  text: string; about: string|null /* question an agent replies to */; at: string /* ISO */;
  sentAs: ChatMode|null /* null for agent */ };
export type ThreadMessages = { messages: ChatMessage[]; readIds: string[] /* steer notes the builder read */;
  older: boolean; asking: string[] /* open run questions */; answering: boolean;
  composer: { mode: ChatMode; can: boolean; reason: string|null; hint: string; planHash: string|null } };
export type NewMessage = { clientId: string /* UUID */; text: string; mode: ChatMode;
  planHash?: string /* required for 'question' */ };
```
Errors are the existing `ApiError {error}`: 400, 401, 403, 404, 413.

## Tickets

### OS-3.1 Message store — backend, P0
- Paths: `contracts/api/chat.ts`, `contracts/ports/work/message-store.ts`, `packages/messages/` (memory, Postgres), `packages/database/migrations/010-messages.sql` (after OS-2's 009).
- Port: `add(draft) -> ChatMessage` (same `threadId`+`clientId` returns the first row), `latest(threadId, {after?, before?, limit})`, `countSince(threadId, author, date)`. Library: `pg` (already used).
- Security: every query filters by `customer_id`; rows are append-only (reuse `refuse_change()`).
- Performance: index `(thread_id, seq)`; unique `(thread_id, client_id)`; insert under a per-thread advisory lock so `seq` never appears out of order.
- Edge: take the next free number if OS-6 lands first; the folder holds 8 files today and the limit is 10.
- Accept: same clientId twice gives one row; `after` returns only newer rows in order; another customer reads nothing; update and delete are refused (`.machine.test.ts`).

### OS-3.2 Read a thread — backend, P0
- Paths: `features/chat/` (`routes.ts`, `timeline.ts`, `composer-state.ts`), `services/local/server/web.ts`.
- `GET /api/threads/:id/messages?after=<seq>` or `?before=<seq>` -> `ThreadMessages`, needs `view`. 50 rows, newest page when neither is given.
- Mode: no run = `saved`; `needs-input` = `answer`; `waitingFor=plan-approval` = `question`; otherwise `steer`. A final run: `can=false`, "This run is over."
- `can` by role: `steer` needs approver; the others need requester (`features/access`).
- Security: thread from the owner-scoped port only, never a run id from the client. Performance: at most one evidence read per kind per request.
- Edge: `after` or `before` not a positive integer, or both: 400. `paused` and later build stages stay `steer`; `hint` says "The builder reads this when it next works."
- Accept: one test per mode; a viewer gets `can=false` with a reason; `readIds` holds a note after `steer-read`; a hidden thread is 404.

### OS-3.3 Send a message — backend, P0
- Paths: `features/chat/send.ts`, `features/steer/note.ts` (extract the note writer; old route keeps its tests), wiring in `services/local`.
- `POST /api/threads/:id/messages` body `NewMessage` -> `ChatMessage`, needs `answer`; `steer` also checks `can(role,'steer')`.
- Order: check, store the message, then act: `steer` adds `steer-note` with id = message id; `question` calls `findOpenPlan` (with `planHash`) then `addQuestion`; `answer` calls `decisions.answer`; `saved` does nothing.
- Security: existing JSON + Origin check and 64 KB cap; author from the session; text trimmed, 1-4000; refuse secrets: only the `secret: true` rules in `connectors/text-filter/local-rules/rules.ts` (the other rules would block ordinary chat and Arabic direction marks); 20 messages a minute per person per thread. Note: steer text reaches agent prompts and the pull request facts.
- Edge: `mode` differs from the server's: 400 "The run moved on, look again." Answer still pending: 400 (existing text). A retry after a failed action finds the row and runs the missing action once; never a second note.
- Accept: each mode writes exactly its record; retry with the same clientId adds nothing; approver-only steer is 403 for a requester; 4001 chars, a secret, the 21st message and a stale mode are refused and store nothing.

### OS-3.4 Agent answers reach the thread — backend, P0
- Paths: `services/plan-talk/answerer.ts` (optional `said(run, {question, answer})` dep), `services/local/workers/plan-talk.ts`.
- `said` also gets the asker's email; it adds an agent message (`about` = the question, clientId = hash of plan hash + question position) to the asker's thread for that run. A question asked elsewhere (OS-5 send) is added first, unless the newest person message there has the same text. `answering` in OS-3.2 comes from `remarksOn`.
- Edge: asker has no thread for the run: skip. A failed answer (the existing "I could not answer that" text) is posted too. Store failure is logged, the plan-chat record stays.
- Accept: ask in the thread, one `tick`, `idle`: one agent message; a second tick adds none.

### OS-3.5 Message list and live updates — frontend, P0
- Paths: `apps/web/features/chat/` (`Thread.tsx`, `MessageList.tsx`, `Message.tsx`, `useMessages.ts`).
- Libraries (npm, 2026-12-28): `@mui/material` 9.6.0, `swr` 2.5.1, `react-markdown` 10.1.0, `remark-gfm` 4.0.1.
- Not used: `@mui/x-chat` 9.0.0-alpha.24 (alpha only). SSE (see 3.7).
- Poll with `?after=` every 2 s while `answering` or mode `steer`, else 10 s; none while the tab is hidden. Merge by id.
- Security: no raw HTML (no `rehype-raw`), images disallowed (they leak data), links `rel="noopener noreferrer"`; the person's text is plain, `pre-wrap`.
- UX: stick to bottom only within 80 px of it; `dir="auto"`; `role="log"`; sent steer notes show "Waiting" then "Read by the builder"; `asking` shows as agent bubbles; a `children` slot after message 2 for OS-4's trace.
- Edge: empty thread ("Say what you need done."); `saved` notice; offline keeps messages and shows a retry line; switching thread never shows the old one's rows; `older` gives a "Load earlier" button that keeps scroll position.
- Accept (Playwright, existing `playwright-core`): a message added on the server shows within 3 s; `<img onerror>` in a message renders as text or nothing; scrolled-up view does not jump; 1000 stored messages load 50.

Continued in [continued/OS-3.md](continued/OS-3.md).
