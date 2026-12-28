## OS-4.5 Time left, progress bar, live refresh (frontend, P0)
- Files: `apps/web/features/trace/{progress.ts,progress.test.ts,StageProgress.tsx,useTrace.ts}`. MUI `LinearProgress`.
- Poll every 2 s while `working`, 10 s while `waiting` or `paused`, stop on `done`, `failed`, `stopped`; `swr` pauses in a hidden tab. A card the user opened stays open across polls. No SSE: the backend pushes nothing.
- Text "about m:ss left", bar `spent/typical` capped at 95. Past typical: "Longer than usual", indeterminate bar. Null estimate: "Working", indeterminate. Waiting: "Waiting for a person", no bar.
- Count down locally from the server's `now`, never the browser's wall clock.
- Edge: stale response with a lower `version` is ignored; factory stopped or an open call from a dead process must not count below zero; reduced motion stops animation.
- Accept: `node --test progress.test.ts` covers the four texts, the 95 cap and a browser clock one hour wrong; Playwright: a stage change on the server moves the highlight within 3 s.

## OS-4.6 Show a prompt (frontend, P1)
- Files: `apps/web/features/trace/PromptViewer.tsx`, `CallList.tsx`.
- "Show prompt" only when `prompt === 'readable'`; fetched on click, shown in a scrolling `<pre>` with `failure`; not kept in browser storage.
- Accept: a viewer sees no button; an admin sees the exact prompt; closing the pane and reopening refetches it.

## Later, not in OS-4
Streaming or showing agent answers needs a new `Agent` callback, stored answers, hidden-test filtering and a push route. That is its own ticket and a security decision.
