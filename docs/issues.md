# Issues found while building

| # | Found in | What happened | Cause | Fix |
|---|---|---|---|---|
| 1 | Setup | Codex refused its default model on this account | Model not on the plan | Workers pass `-m gpt-5.6-terra` |
| 2 | Setup | `claude -p` cannot sign in | The saved sign-in ran out | Sonnet runs as a Claude thread or through Kiro. Needs the owner to sign in again |
| 3 | Setup | Pulse refuses new plan items with 403 | This account has no access to the project plan | Tickets live in `tickets/` behind the ticket-source port |
| 4 | V1-001 | The import gate refused shared packages that use each other | The rule was stricter than the design needs | Packages may import packages |
| 5 | V1-018 | A run does not say who asked for it | The `Run` shape has no requester | The first event, `Run started`, holds the person. `features/needs-you` reads it there |
| 6 | Wave 1 | The machine slowed to a crawl (load 256 on 8 cores) | 30 sessions started at once, each running the full test set | Start in groups, and let a ticket gate run only its own tests |
| 7 | V1-035 | Style files have numbered names, such as `panel-3.css` | The 80-line limit was met by cutting, not by naming | Open. The rule in `docs/working-rules.md` already says split by job |
| 8 | V1-037 | The merge panel does not link a local pull request, the run page does | Two tickets wrote the same rule apart | Open as V1-041, for the factory to fix |
| 9 | V1-029 to 031 | Approving a merge needs the owner role, so one owner is not enough | The person who asked may not approve | Two people with the owner role exist locally |
