# Company OS production specs

- sign-in-and-access — 2 MISSING: public origin deployment test; browser auth journey.
- folders-and-threads — 2 MISSING: scalable list; browser coverage.
- chat-and-composer — 2 MISSING: timeline virtualization; browser coverage.
- run-trace — 2 MISSING: out-of-order reply test; rendered trace test.
- details-pane — 2 MISSING: focus-return test; 360 px test.
- plan-review-and-comments — 2 MISSING: stale anchors; selection-to-send test.
- approvals-and-steering — 2 MISSING: changed-plan test; retry idempotency.
- notifications — 2 MISSING: hidden-tab polling; race/navigation test.
- tasks — 3 MISSING: current-person backend query; authorization tests; scaling.
- admin-runs — 2 MISSING: hidden-tab polling; control journey.
- admin-people — 2 MISSING: server paging/search; refusal journey.
- admin-usage — 2 MISSING: server pagination; prompt rendering test.
- factory-switch — 2 MISSING: fail-closed admission test; restart journey.
- appearance-and-profile — 2 MISSING: server preference; contrast/no-flash tests.
- connectors — 2 MISSING: OAuth/timeout journey; provider library verification.
- command-palette — 2 MISSING: shortcut/focus tests; role-filter coverage.

## Top 10 gaps

1. Public-origin auth deployment is not proven: `services/local/server/up.ts`.
2. Task routing is a client `waiting` filter, not current-person authorization: `apps/web/components/tasks/Tasks.tsx`.
3. No end-to-end browser suite proves the major user paths: `apps/web/e2e/` is absent.
4. Folder, chat, task, people, and usage lists lack server pagination/virtualization.
5. Factory fail-closed behavior is not tested across worker admission and restart.
6. Plan anchor reconciliation is absent when a plan changes.
7. Notification and admin polling do not stop in hidden tabs.
8. Theme contrast and first-paint behavior have no rendered verification.
9. Approval and steering POST retries are not idempotency-key protected.
10. Web verification of library maintenance was blocked by Exa DNS; no status was inferred.
