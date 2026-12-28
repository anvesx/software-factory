# Admin usage

## What it must have
- 7/30/90-day totals, cost flags, model/stage breakdown, paged runs, and on-demand prompt detail.
- Null data must say “No data”, never zero.

## Pitfalls
- Floating-point dollar formatting loses accounting precision.
- Prompt content is customer data and must not enter browser persistence.

## Libraries
- Repo has React/SWR/MUI (MIT); charts are implemented as CSS bars.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Require `see-usage`; render prompts as text; keep them out of storage and logs.

## Performance
- Fetch only on day-range change; defer call detail; target 500 run rows with 50-row client page.

## Edge cases
- Empty range, missing machine cost, calls without tokens, unknown stage, and 404 run id.

## L8 checklist
- [x] DONE strict periods: `contracts/api/usage.ts`.
- [x] DONE sum tests: `features/usage/usage-sums.test.ts`.
- [x] DONE display formatting: `apps/web/components/admin/usage/format.ts`.
- [ ] MISSING server-side pagination for `UsageView.runs`.
- [ ] MISSING browser test confirming prompt HTML renders as text.
