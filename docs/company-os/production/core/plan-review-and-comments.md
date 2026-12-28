# Plan review and comments

## What it must have
- Markdown plan, source preview, text selection, anchored draft comments, and one batched send.
- Preserve drafts only for the signed-in user and current run.

## Pitfalls
- Character offsets break when the plan changes.
- Session storage can be stale, malformed, unavailable, or contain another person's draft.

## Libraries
- Repo has `react-markdown` 10.1.0 and `remark-gfm` 4.0.1 (MIT).
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Never allow Markdown HTML; clear drafts on user/run key change and validate comment text server-side.

## Performance
- Poll a live plan every 2 s only; render source/preview lazily; target 100 comments under 100 ms.

## Edge cases
- Plan absent, changed hash, overlapping selection, storage denial, and a 50 KB plan.

## L8 checklist
- [x] DONE plan and request contracts: `contracts/api/plan-talk.ts`, `contracts/api/workspace/plan-send.ts`.
- [x] DONE anchored rendering: `apps/web/components/plan/PlanArticle.tsx`.
- [x] DONE guarded session store: `apps/web/components/plan/draftStore.ts`.
- [ ] MISSING stale-anchor reconciliation when fetched plan hash changes.
- [ ] MISSING browser test for selection through batched send.
