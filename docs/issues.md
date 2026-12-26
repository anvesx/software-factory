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
| 10 | V1-028 | Built code that switches off the test assertions passed verify | The two trap tests ran in a separate process from the hidden tests | V1-056 runs a trap inside every hidden test file. Found by an independent reviewer (Codex) with a failing test |
| 11 | V1-031 | A changed pull-request record could merge files nobody verified | The record is not signed and the step trusted it | V1-057 compares the files with the verified patch before a merge |
| 12 | V1-020, V1-022 | No real worker could run inside the lock | Each part was tested alone. The live test used an open sandbox, not the real one | V1-058 for Codex, one more allowed host for Kiro in V1-038 |
| 13 | V1-022 | Gemini cannot run inside the lock | It signs in through the Mac keychain, which stays shut | Not used in version 1 |
| 14 | V1-010 | The test store refuses two customers with the same ticket number. Postgres allows it | The test store ignores the customer | Open as V1-059, for the factory to fix |
| 15 | V1-033, V1-036 | The console page was blank in a real browser | A console file imported a function the web server does not send. Node could load it, so every test passed | V1-060 fixes it and adds a check that reads each console file as the server sends it |
| 16 | V1-029, V1-031 | After main moved, a checked change was never pushed again, and its run would stop at the merge | Step 12 compared only the change's fingerprint. A change keeps its fingerprint when it moves onto a new main | V1-061 |
| 17 | V1-024, live run of V1-043 | The run failed because two new tests already passed | The rule was right. The writer was never told how to test what must not happen | V1-062 |
| 18 | V1-024, live run of V1-045 | The run failed because 5 tests passed against every broken copy | The writer could send 4 copies for 9 examples, and its second try did not show its first answer | V1-062 |
| 19 | V1-024, second live run of V1-045 | The run failed because no new test ran, three times in a row | The writer was told `not-run` and never saw the error of the test runner | V1-063 |
| 20 | V1-022, live runs | The log shows about 100 refused addresses, such as `registry.npmjs.org` | Agent programs look for updates and helpers. The door refuses everything but the model addresses | None needed. The refusals show that the lock works |
| 21 | Merging by script | Two tickets were marked closed after their gate had refused them | The merge script ended with success when a gate failed | Fixed by hand. Close a ticket only after its merge is in the history |
| 22 | V1-024, second live run of V1-043 | A test writer's answer was refused as unreadable, three times in a row | The reader started at the first `{`, which can be a code snippet before the answer. The refused answers were not kept, so this cause is likely but not proven | V1-064 |
| 23 | V1-041, plan approval | The visible test wanted the raw address shown for a refused link; the hidden test wanted the label shown today. Passing both would have changed the page | The ticket said "still shows as text" and did not give the text | The approver sent the plan back with the exact text |
| 24 | V1-037, plan panel | A long code line made the whole page scroll sideways | The code block had no scroll of its own | V1-065 |
| 25 | V1-024, second plan of V1-041 | Step 7 accepted five new tests that no build could pass | They called a function with too few arguments, so they crashed. A crash counted as the failure step 7 wants to see | V1-066. The run was stopped before any code was written |
| 26 | V1-041, plan approval | A plan that was sent back could not be approved by the same person | This is the rule: whoever adds to a run may not approve it. With one approver, sending back ends the run | Stop the run, put the note in the ticket and start again. Two approvers would avoid this |
| 27 | V1-063, failed answers | A refused worker answer is stored nowhere, so its cause can only be guessed or reproduced | The run keeps the refusal reason, not the answer | Open. Known limit of version 1 |
| 28 | V1-041, third plan | Both visible tests passed a whole screen state where the page needs a run, so both crashed | The factory was still running the code from before V1-066 | The run was stopped and started again on the new code |
| 29 | V1-047 and V1-041, plan approval | A writer asserted a wrong result on purpose, "to make it fail". No build could pass the set | Step 7 refused every new test that passes today, so an honest test of what must stay was impossible | V1-067. Both runs were stopped before any code was written |
| 30 | V1-066, test names | A test with `#` or a backslash in its name reads as `not-run` | The test runner prints those characters with a backslash in front, and the reader looks for the plain name | Open. Older than V1-066 |
| 31 | V1-042 and V1-050, plan approval | Both visible sets fail the type check, so no build could pass step 11. The builder may not edit tests | Step 7 ran the new tests but never linted or type-checked them | V1-068. Both runs were stopped and start again after it |
| 32 | V1-045, merge panel | The panel reads "passed: passed" and "broken copy 1", and never says what was broken | The check stores a short verdict and no detail | Open. Wording only |
| 33 | V1-045, step 7 | One answer from the `glm` worker took over 9 minutes in a run and 41 seconds in a direct call | Not known. The limit is 10 minutes per answer | Open. Watch it |
| 34 | V1-066, crash check | A timeout, a `describe` suite or a parent of a failed subtest prints `ERR_TEST_FAILURE`, so naming one in a test set gets the set refused | The crash check reads only the assertion line | Open. The refusal is safe, the message is not clear |
| 35 | V1-059, step 7 | The bug makes the code throw, so every honest test crashed and the run failed after three tries | Step 7 refuses crashes and never said that a throw can be asserted | V1-069 |
| 36 | V1-043 and V1-046, step 10 | The approved plan told the builder to edit an existing test, and step 10 refused the edit, so each run lost a build try | Step 6 accepts any path that is inside the ticket and never says that tests are written elsewhere. I approved both plans without seeing it | V1-070 |
| 37 | V1-041, step 7 | A visible test asked for a page both without and with a raw script tag, so no build could pass it | The test failed on today’s code, which is all step 7 checks. Reading the tests before approving the plan caught it | Exact text added to the ticket. The check itself is still open |
| 38 | V1-042, step 7 | The test writer named an existing test file three times and used all its tries | The refusal says only that the file exists, not what to do about it | V1-071 |
| 39 | V1-059, step 7 | The test writer let the bug throw in all three tries, although each refusal named `assert.doesNotReject` | Open: the hint works when followed, the glm writer did not follow it | The exact call is now in the ticket |
