# Details pane

## What it must have
- A closeable run-details pane with stages, outputs, environment, and connections.
- A no-run thread must explain why details are unavailable.

## Pitfalls
- Details and trace can disagree if they use differently versioned reads.
- A narrow pane can trap keyboard focus or hide the close action.

## Libraries
- Repo has React and MUI (MIT); no extra panel library is necessary.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Use server-authorized run details; render environment values as text.

## Performance
- One visible-pane fetch; stop polling terminal runs; target P95 under 300 ms.

## Edge cases
- Null run, closed pane during response, long output, 403, and a connection that was removed.

## L8 checklist
- [x] DONE pane shell and close label: `apps/web/components/details/DetailsPane.tsx`.
- [x] DONE run polling: `apps/web/components/details/RunSections.tsx`.
- [x] DONE data source: `features/runs/view/detail.ts`.
- [ ] MISSING focus-return test after closing the pane.
- [ ] MISSING responsive browser test at 360 px.
