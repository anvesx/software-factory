### Analysis of Test Coverage

**Existing Tests (21 tests):**

counts.test.ts:
1. "an owner's approval of the checked commit moves the run on" - basic approval
2. "an approval followed by changes-requested does not count" - verdict change
3. "changes-requested followed by an approval counts" - verdict restoration
4. "an approval followed by dismissed does not count" - verdict change
5. "dismissed followed by an approval counts" - verdict restoration
6. "one person's refusal does not stop a second owner's approval" - multiple approvers
7. "two owners approving at once is one approval" - deduplication
8. "a closed pull request is left alone, and a merged one still counts" - PR state

refused.test.ts:
9. "the person who asked: told once, also after a restart" - requester approval
10. "a role below owner: told once, also after a restart" - wrong role
11. "a person who was switched off: told once, also after a restart" - inactive person
12. "an unknown account: told once, also after a restart" - unknown account
13. "an older commit: told once, also after a restart" - old commit approval
14. "a branch with commits nobody checked is refused, even for its newest commit" - branch change
15. "approving the checked commit after an older one counts" - approval after older
16. "a comment GitHub did not take is tried again" - retry behavior

timing.test.ts:
17. "GitHub is asked at once, and then every ten seconds" - timing
18. "ticks that overlap ask once" - concurrency
19. "only a run that waits for the merge approval and has a pull request is looked at" - run filtering
20. "a failure is logged, holds up no other run, and is tried again after a minute" - failure handling
21. "an approval given on the page at the same moment is not an error" - concurrent approval

**New Tests (10 tests):**

zz-review.test.ts:
1. "a review with a deleted GitHub account (null user) is ignored" - null user handling
2. "the same refusal is not posted twice after a restart" - refusal deduplication
3. "requester approval followed by owner approval: requester refused, owner approved" - sequence
4. "dismissive followed by changes-requested followed by approval: only latest counts" - multi-step sequence
5. "approval comment format: no email addresses in the comment" - comment formatting
6. "multiple owners approving same commit: only one merge approval recorded" - deduplication
7. "a person who has not connected GitHub gets exactly one refusal comment" - retry refusal
8. "approval on merged pull request counts" - merged PR state
9. "run that moves on is not affected by subsequent GitHub reviews" - state transition
10. "approval refusal comments do not include email addresses" - email privacy

**Unique new behaviors not covered by existing tests:**
- Tests 1, 2, 3, 4, 5, 7, 8, 9, 10 are genuinely new
- Test 6 ("multiple owners approving same commit") is similar to existing test 7 but tests it differently
