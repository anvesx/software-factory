# Issues found while building

| # | Found in | What happened | Cause | Fix |
|---|---|---|---|---|
| 1 | Setup | Codex refused its default model on this account | Model not on the plan | Workers pass `-m gpt-5.6-terra` |
| 2 | Setup | `claude -p` cannot sign in | The saved sign-in ran out | Sonnet runs as a Claude thread or through Kiro. Needs the owner to sign in again |
| 3 | Setup | Pulse refuses new plan items with 403 | This account has no access to the project plan | Tickets live in `tickets/` behind the ticket-source port |
| 4 | V1-001 | The import gate refused shared packages that use each other | The rule was stricter than the design needs | Packages may import packages |
