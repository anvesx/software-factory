### OS-3.6 Composer — frontend, P0
- Paths: `apps/web/features/chat/` (`Composer.tsx`, `useSend.ts`).
- MUI `TextField multiline maxRows={6}` with `autoComplete="off"`, `inputProps.maxLength=4000`, one send `IconButton`. No Select, Menu, Autocomplete, slash or @ popup, or model picker: **no dropdowns in any text box**.
- Enter sends, Shift+Enter is a new line, IME composing does not send. `clientId = crypto.randomUUID()`, kept across retries of the same text.
- Placeholder is `composer.hint`; disabled with `composer.reason` shown as visible text, not only a tooltip.
- Slot for OS-5: `pending?: {node: ReactNode; count: number; send(note: string): Promise<void> /* rejects: keep the text */}` renders stacked above the box; when `count > 0`, send calls it, even with empty text.
- Edge: failed send keeps the text and shows the server's `error`; double Enter sends once; draft kept per thread in memory; 320 px width.
- Accept: keyboard cases above; no `combobox`, `listbox` or `menu` role exists in the composer; a 400 keeps the draft; with a `pending` slot, one Enter calls it once.

### OS-3.7 Server-sent events — both, P1
- Do only if polling load or delay is measured as a problem. `GET /api/threads/:id/events` (needs `view`), `text/event-stream`, event `changed`, data `{seq: number}`; the client then refetches with SWR. Browser `EventSource`; no library.
- Paths: `services/api/routing`, `services/api/server.ts`, `features/chat/events.ts`, `useMessages.ts`.
- Security: re-check the session every 60 s and close on failure; at most 5 streams per person. Performance: 25 s heartbeat; one in-process notifier, not one DB poll per client.
- Edge: verify the Next rewrite does not buffer (else keep polling); reconnect falls back to a full fetch; a second server instance needs Postgres `LISTEN/NOTIFY`.
- Accept: a new message shows within 1 s through the Next rewrite; with the stream blocked, polling still delivers.

## Order
3.1 -> 3.2 -> 3.3 -> 3.4; 3.5 and 3.6 after 3.2/3.3 (need OS-2's shell); 3.7 last.
