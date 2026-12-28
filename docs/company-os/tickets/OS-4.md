# OS-4 Run trace side pane

One card per stage (the ten in `CONSOLE_STAGES`), closed by default, current one highlighted with time left and a bar.
Reference: `company-os-ui/js/chat.js` (`Trace`, `Stage`), `css/os.css` 88-108. Its text, streams and clock are mock: copy layout only.

## What the backend has

| Need | Today | Decision |
|---|---|---|
| Stage state, tries, start, seconds | `RunDetail.stages` | reuse |
| Input | exact prompts in `agent_calls` (admin only) | role-gated, one call at a time (4.3) |
| Context | workers, models, tokens per call; diagnosis files, plan paths | add to trace |
| Output | latest evidence per kind, no timestamps | add to trace |
| Agent answer text, tool calls, streaming | not stored; `Agent.ask` returns one whole string | **left out**; poll saved records |
| Time left | no estimate | add: median of past runs (4.2) |

Also left out: "Done when", typed-line animation, per-retry cards (one card per stage, with `tries`), watch-stage output (nothing saved).

Depends on OS-2 (`apps/web` shell). OS-3 has an inline slot for the trace: it gets a button that opens this pane. OS-5 shares the right pane: one open at a time.
The `tools/gate.ts` ticket-path check reads `tickets/`; whoever cuts gate tickets copies each `Files` line into `paths`.

## Types: `contracts/api/trace.ts` (new, used by 4.1-4.6)

```ts
import type { ConsoleStage, RunStatus, StageView } from './console.ts';
import type { AgentCallUsage } from '../ports/accounts/usage.ts';
export type Fact = { label: string; values: string[]; cut: boolean }; // plain text
export type TraceCall = { id: string; worker: string; models: string[]; at: string; tookMs: number | null;
  failed: boolean; inputTokens: number | null; outputTokens: number | null; // null: not reported
  prompt: 'readable' | 'hidden' };
export type TraceStage = StageView & { input: Fact[]; context: Fact[]; output: Fact[]; calls: TraceCall[] };
export type Estimate = { typicalSeconds: number; spentSeconds: number; samples: number };
export type TraceView = { runId: string; version: number; status: RunStatus; current: ConsoleStage;
  now: string; estimate: Estimate | null; stages: TraceStage[] };
export type PromptView = { id: AgentCallUsage['id']; prompt: string; cut: boolean; failure: string | null };
```

## OS-4.1 Trace read route (backend, P0)
- Files: `contracts/api/trace.ts`, `features/runs/trace/{routes,trace,facts,calls}.ts` and tests, `services/local/server/web.ts`. No new library, port or migration.
- Placement: inside `features/runs`, not a new feature folder, because `AGENTS.md` forbids one feature importing another and this reuses `stageViews`, `STAGE_OF` and `shownTests`.
- `GET /api/runs/:id/trace` -> `TraceView`, `needs: 'view'`. Reads `RunStore.get/events/evidence`, `stageViews(withStages(events))`, `Usage.calls`.
- Call to card: `STAGE_OF[call.stage]`; `plan-talk` calls are excluded. A stage with `tries > 0` that is not current is `done` (spec runs again after plan, and `stageViews` would leave plan `todo`).
- Facts (input | output): intake ticket id, title | goal, out of scope, files expected, answers. spec goal, repo | cause, visible test names. plan cause | plan summary, steps.
  gate-plan plan summary | approver (`plan-approval.payload.approver`), send-back notes. build plan steps, feedback | commit, files changed. verify commit | check names, pass/fail, detail.
  review check names | findings, PR number and URL. gate-merge PR | merge approver. merge PR | commit. watch merge commit | none.
- Context: repo, diagnosis `files` (spec on), plan `paths` (build on).
- Security: build facts from an allow-list, never spread records. `hidden-tests` is never read here: no path, name, content or count. `prompt` and `failed` text are absent from the body; `failed` is a boolean.
  `prompt: 'readable'` only if the role has `see-usage`, and for calls with `stage === 'planned'` (they can hold hidden tests) also only if `shownTests` rules allow hidden tests; export `maySeeHidden` from `features/runs/view/shown-tests.ts`.
- Performance: cut each value at 2,000 characters and each list at 50, set `cut`. Do not compute the diff. Response under 200 KB, p95 under 300 ms with 100 calls.
- Edge: unknown or other customer's run 404; no calls gives `[]`; token `0` with `callsWithoutTokens > 0` gives null; evidence is latest only, so after a loop back the card shows the last attempt's result.
- Accept: viewer and admin bodies for a run with a sentinel hidden test, sentinel prompt and sentinel failure text contain none of the three; 404 for a foreign run; a run queued -> diagnosed -> planned shows plan `done`; a call saved at `building` is on the build card.

## OS-4.2 Time estimate (backend, P0)
- Files: `features/runs/trace/estimate.ts` and test.
- `typicalSeconds` = median, over the customer's 20 latest `closed` runs, of total seconds in the current stage (all visits). `spentSeconds` = this run's total up to `now`. Both skip time spent in side exits (paused, needs input, failed).
- `estimate: null` when fewer than 3 samples, stage is `gate-plan`, `gate-merge` or `watch`, or status is not `working`.
- Performance: reading events per run is N+1; cache the medians per customer for 60 s with the injected clock.
- Edge: stage re-entered counts all visits; zero median gives null; clock skew never gives negative seconds.
- Accept: samples 60/120/600 give 120; two samples give null; a 10 minute pause does not change either number; second request within 60 s reads no history.

## OS-4.3 One prompt on demand (backend, P1)
- Files: `features/runs/trace/prompt-route.ts` and test.
- `GET /api/runs/:id/trace/calls/:callId` -> `PromptView`, `needs: 'see-usage'` (admin).
- Security: the call must belong to that run and customer, else 404. A `planned` call without the hidden-test right: 403. Send `Cache-Control: no-store` (check `sendJson`; if it needs `services/api/errors`, add it to paths). Never log the prompt.
- Performance: cut at 100,000 characters, `cut: true`.
- Accept: owner role 403; requester-admin on a `planned` call 403 and body has no sentinel; another run's `callId` 404; admin gets the exact saved prompt of a build call.

## OS-4.4 Pane and stage cards (frontend, P0)
- Files: `apps/web/features/trace/{TracePane,StageCard,FactList,CallList}.tsx`, `useTrace.ts`.
- Libraries (`npm view`, 2026-12-28): `@mui/material` 9.6.0, `@mui/icons-material` 9.6.0 (`Drawer`, `Accordion`), `@emotion/react` 11.14.0, `@emotion/styled` 11.14.1, `swr` 2.5.1.
- Ten cards in order, all closed. Header: name, state word, tries if over 1, duration. Body: Input, Context, Output; an empty one says "Nothing recorded". Current card highlighted by colour and `aria-current="step"`.
- Security: all values as text nodes, no markdown or HTML; the PR link only if it starts `https://github.com/`, with `rel="noreferrer"`.
- Performance: fetch only while the pane is open; unmount closed card bodies.
- Edge: loading, error with retry, run with no events, 375 px full-width drawer, `dir="auto"`, `cut` shows "Shortened".
- Accept (`playwright-core`, real local backend): opens with zero cards expanded; one click opens one card; keyboard toggles it; `<img onerror>` in a finding shows as text; no request for `/trace` while closed.

Continued in [continued/OS-4.md](continued/OS-4.md).
