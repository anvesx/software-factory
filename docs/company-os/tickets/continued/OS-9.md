## OS-9.9 Enforce the stop. P0. Backend. After 9.8
paths: services/step-runner, services/local, services/model-door/cap
- While stopped: the tick starts no steps and no plan-talk answers; `Spending.reserve` (wrapped in `services/local`) throws `FactoryStopped`; the model door answers 403 with its sentence, as for the daily limit.
- A step in flight that then fails or throws saves nothing and leaves the run as it was, so it retries after start. A step that succeeds is saved. Without this, `pauseRun` would pause every live run.
- Card watching, approvals, human decisions and run controls still work; new runs wait. Gemini calls already sent finish and are billed. Sandboxes are not killed.
- Performance: one indexed newest-row read per tick and per model call; no cache, so stop acts within 1 s.
- Accept: stopped, a queued run does not move and no `gemini_calls` row is added; a held step that fails after stop leaves state and events unchanged; after start the run continues with no manual resume.

## OS-9.10 Factory tab and stopped banner. P0. Frontend. After 9.8
paths: apps/web/app/admin/factory, apps/web/app/factory-banner
- Uses OS-9.8 routes. State, who, when, note; Stop or Start with a confirm dialog that says work already sent to Gemini still finishes.
- Banner "Factory stopped" for every signed-in person (OS-2 shell mounts it); swr poll 10 s. Runs stat "working" reads 0 while stopped.
- Edges: two admins at once, last write wins and the next poll shows it; a failed request keeps the old state and shows the error.
- Accept: stop in one browser shows the banner in another within 10 s; a non-admin sees the banner and no button.
