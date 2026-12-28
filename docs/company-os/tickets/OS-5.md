# OS-5: plan viewer and highlight comments

A person reads the plan beside the thread, highlights text, stacks comments on the composer, sends them all at once, then iterates in chat. Build order: 5.1, 5.2, 5.3, then 5.4, 5.5, 5.6. P0 is 5.1 to 5.6.

**Decisions taken (change here if wrong)**
- Sending never rewrites the plan. It stores the comments and asks the agent in chat. "Ask for a new plan" stays the existing `POST /plan/revise` (role approver).
- Unsent comments live in the browser (`sessionStorage`, key `plan:<email>:<runId>`). The server sees them only on send.
- Needs OS-2 (the `apps/web` shell, sign-in rewrite) and OS-3 (composer). Neither exists yet.
- The backend's configured `origin` must be the web app's public origin, or `checkPost` refuses every POST behind the Next rewrite.

**Versions** (`npm view`, 2026-12-28): `react-markdown` 10.1.0, `remark-gfm` 4.0.1, `@mui/material` and `@mui/icons-material` 9.6.0, `next` 16.5.3, `react` 19.3.1, `playwright-core` 1.66.1 (already in the repo).
No `rehype-raw`, so no HTML sanitizer is needed. No highlighting or anchoring library.

**All tickets:** 80 lines a file, 10 files a folder. `features/plan-talk` has 9 files and `routes.ts` is at 80 lines, so new backend code goes in `features/plan-send`.

## OS-5.1 Atomic, once-only write to the evidence log (backend, P0)
- Files: `contracts/handoff/evidence.ts` (79 lines: move `EvidenceLog` to `evidence-log.ts` and re-export), `connectors/run-store/postgres/`, `packages/test-kit/memory-store.ts`.
- Type: `addOnce(key: string, records: NewRecord[]): Promise<boolean>`, where `NewRecord = { [K in EvidenceKind]: { kind: K; body: EvidenceMap[K] } }[EvidenceKind]`. `false` means this key is already stored.
- Postgres: one transaction, `pg_advisory_xact_lock(hashtext(run.id))`, look for `body->>'batchId' = key` in this run and customer, then insert all. Parameterised SQL only.
- Accept: two concurrent calls with one key store one set (machine test on Postgres); a failing second insert leaves zero rows; memory store passes the same cases.

## OS-5.2 Send all comments in one request (backend, P0)
- Files: `features/plan-send/{send.ts,routes.ts,send.test.ts}`, `contracts/api/plan-send.ts`, `services/local/server/web.ts` and `services/local/workers/plan-talk.ts`; add `batchId?: string` to `plan-comment` and `plan-chat`.
- Route: `POST /api/runs/:id/plan/send`, needs `answer`.
```ts
type PlanSendRequest = {
  planHash: string;
  batchId: string;                 // crypto.randomUUID(), checked as a UUID
  comments: { section: string; quote: string; text: string }[]; // 1..20
  note: string;                    // '' allowed, max 4000
};
type PlanSendResponse = { ok: true; repeated: boolean };
```
- Limits as in `remarks.ts`: section 1..200, quote 0..1000, text 1..4000, all trimmed. Reuse its checks; do not copy them. Whole body max 64 KiB (`posts.ts`, 413).
- Order: validate, return `repeated: true` if `batchId` is stored, then `findOpenPlan`, then refuse if the agent still owes an answer, then `addOnce`.
- Writes N `plan-comment` and one `plan-chat` authored by the person. Its text is `note`, or `I left N comments on the plan. What should change?`. The existing answerer and `talkPrompt` then need no change.
- Author comes from `me.email`, never from the body. Ignore unknown fields.
- Errors (400 unless said): `The plan changed, look again.`, `This plan is no longer waiting for an answer.`, `The agent is still answering. Wait a moment.`, 404 for another customer's run, 403 for a viewer.
- Accept: 3 comments give 3 records plus 1 chat message; one invalid comment stores nothing; same `batchId` twice (also after the plan changed) stores once and answers `repeated: true`; stale hash stores nothing; 0 or 21 comments refused.
- The old `POST /plan/comments` stays while the console uses it.

## OS-5.3 Plan pane and header (frontend, P0)
- Files: `apps/web/features/plan/{PlanPane,PlanHeader,PlanMarkdown,PlanSource}.tsx`, `usePlan.ts`, `plan-api.ts`.
- Route: existing `GET /api/runs/:id/plan` returning `PlanTalk` (`contracts/api/plan-talk.ts`). Import the type; do not restate it.
- One header row: `<ticketId>-plan.md`, preview/source toggle, copy, outline slot (5.4), close. MUI `Toolbar`, `ToggleButtonGroup`, `IconButton`; each has an accessible name. Layout follows `company-os-ui/js/panes.js`.
- Preview is `react-markdown` with `remark-gfm` (the plan has tables and task lists). Source is `<pre>{text}</pre>`. Copy uses `navigator.clipboard.writeText(text)` and shows copied or blocked.
- Security: no `rehype-raw`, no `dangerouslySetInnerHTML`; keep the default `urlTransform`; `disallowedElements={['img']}` (a remote image leaks that the plan was read); links get `target="_blank" rel="noopener noreferrer"`. Plan and quotes are untrusted text.
- Refresh: every 2 s while `answering`, else 15 s; stop when the tab is hidden. `PlanMarkdown` is memoised on `text`.
- Edges: no run, or 404 "no plan yet" (empty state); `open: false` (read only, no comment button); fetch failure (keep last plan, show Retry); 401 (OS-1 sign-in).
- Performance: load the markdown bundle only when the pane opens (`next/dynamic`). A 200 KB fixture renders under 1 s; selecting text does not re-render the markdown.
- Accept: fixture with `<script>`, `<img onerror>`, `[x](javascript:alert(1))` and `![p](https://e.example/p.png)` runs nothing, requests nothing external, and keeps no `javascript:` href; source and copy equal `text` byte for byte; close returns focus to the opener.

## OS-5.4 Outline popover (frontend, P1)
- Files: `apps/web/features/plan/Outline.tsx`. MUI `Popover` and `List`.
- Read `h1,h2,h3` from the rendered article (no slug plugin, `#` lines inside code fences never count). Mark the one being read; click scrolls to it; respect reduced motion. Hidden in source view.
- Accept: duplicate headings each scroll to their own place; no headings disables the button; Escape closes and restores focus.

## OS-5.5 Highlight to comment (frontend, P0)
- Files: `apps/web/features/plan/{anchor.ts,useSelection.ts,CommentButton.tsx,CommentForm.tsx,anchor.test.ts}`.
- `type Draft = { id: string; section: string; quote: string; text: string; planHash: string }`.
- `section` is the nearest heading above the selection start, else the plan's title; cut to 200. `quote` is the selected text, cut to 1000 with a visible "shortened" note.
- Show the highlight with the CSS Custom Highlight API (no DOM change); where unsupported, show no highlight and keep the quote in the card. Highlight by range while the plan is unchanged.
- Enter adds, Shift+Enter is a new line, Escape cancels, IME composing does not submit. Works by keyboard selection and touch.
- Edges: whitespace-only or outside-the-article selection (no button); across blocks (keep the whole quote); table cells and code blocks (allowed); refresh while the form is open (typed text stays).
- Accept: `anchor.test.ts` covers section choice and both cuts; in the browser, selecting a sentence shows "Comment" and adding it puts one card on the composer.

## OS-5.6 Stack above the composer and send all (frontend, P0)
- Files: `apps/web/features/plan/{PendingComments.tsx,drafts.ts,send.ts,drafts.test.ts,send.test.ts}`; the OS-3 composer takes the stack as a slot.
- Header `N plan comments, sent together`; each card has quote, text, remove. Text is rendered as plain text. Cards stay when the pane closes and after reload.
- Send posts 5.2 with the composer text as `note`. One `batchId` per attempt set, saved with the drafts; reuse it on retry; new one after success or any edit of the drafts or note. Disable Send while in flight.
- With no drafts and the plan pane open, the composer posts `POST /plan/ask` `{ planHash, text }`. Replies come from `PlanTalk.chat`, shown in the thread while `answering`.
- Clear drafts and note only on `ok: true`. On network error or 5xx keep all and offer Retry. On 400 refetch the plan, keep all, show the server's sentence.
- Stale plan (`draft.planHash` differs): mark each card "Written on an earlier version", block Send until the person presses "Keep for this version" or removes it. No silent re-anchoring.
- At 20 drafts, or a body over 64 KiB, say so before sending. `open: false` blocks Send and keeps the cards readable and copyable.
- Accept: double click or Enter twice sends one request; dropped response then Retry stores one set (same `batchId`); stale plan keeps drafts and sends nothing until confirmed; after success the stack is empty and the message and reply show in chat.

Continued in [continued/OS-5.md](continued/OS-5.md).
