# Chat and composer

## What it must have
- Ordered messages, older-page loading, role-aware composer, and steer/question/answer states.
- Keep the scroll pinned only when the reader is already near the bottom.

## Pitfalls
- Duplicate polling responses can reorder messages.
- Rendering user Markdown as HTML creates an XSS boundary.

## Libraries
- Repo has `react-markdown` 10.1.0 and `remark-gfm` 4.0.1 (MIT); SWR is installed.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Validate input in `features/chat/send-input.ts`; do not enable raw HTML in Markdown.

## Performance
- Poll 2 s while answering/steering and 10 s otherwise; cap visible DOM rows at 200.

## Edge cases
- Offline retry, empty thread, concurrent sends, duplicate message id, and 10,000-character text.

## L8 checklist
- [x] DONE API model: `contracts/api/workspace/chat.ts`.
- [x] DONE input validation: `features/chat/send-input.ts`.
- [x] DONE deduplicating page merge: `apps/web/components/chat/useMessages.ts`.
- [ ] MISSING virtualized timeline in `apps/web/components/chat/Stream.tsx`.
- [ ] MISSING browser test for send, retry, and pagination.
