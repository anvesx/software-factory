## OS-5.7 Ask for a new plan from the pane (frontend, P1)
- Files: `apps/web/features/plan/ReviseButton.tsx`. `POST /api/runs/:id/plan/revise` `{ planHash }`, shown when `may.revise`.
- Disabled with a reason while `answering`, while drafts are unsent, or with no comment or chat on this version.
- Accept: success leaves the pane read only until the new `planHash` arrives; earlier comments are not shown as current.

## Checks before done
`pnpm gate` for backend tickets; `node --test` for the `.ts` tests; a `playwright-core` browser run for the acceptance lines in 5.3 to 5.7, with its real output in the report.
