# What we learned

Each line is a lesson and where it now lives. A lesson that is not a rule, a test or a gate will be forgotten.

| Lesson | Now enforced by |
|---|---|
| Agents add files and options nobody asked for | Ticket `paths`, checked by `pnpm gate <id>` |
| Agents write long files | The 80-line gate |
| An agent that can edit `.git` can run code on the host later | `packages/git-room` keeps git data outside the agent's folder |
| Worker programs call many hosts at start, such as npm and GitHub | The model door allows only model hosts. Checked with all four workers |
| Many sessions at once are slower than a few, because each one runs tests | Not enforced. Four to six at a time worked on 8 cores |
| A thread keeps to its ticket when the ticket names the folder, the exports and the tests | The ticket template and the `paths` gate |
| Two people write the same rule in two places when neither can see the other | Not enforced. The reviewer looks for it, and it becomes a ticket |
| A part that passes its own tests can still fail when joined to the next part | A live test of every worker through the real lock and door, in V1-038 |
| A reviewer said six tests passed when one failed | Not enforced by code. The owner reruns every reviewer test before believing it |
| A stand-in used by tests can be stricter or looser than the real thing | Not enforced. V1-059 fixes the one we found |
| An independent reviewer that must write a failing test found two real holes in five reviews. Reading the code had found neither | Not enforced. Reviews of risky parts ask for a failing test |
| A strict check needs a prompt that says how to pass it. The first two live runs failed on a rule the writers had not been told | The prompt in `steps/07-specify` now says it, in V1-062 |
| A second try is wasted when the writer cannot see its first answer | `askJson` shows the refused answer, in V1-062 |
| A ticket that adds a required field to a contract must name every folder that builds that record | Caught by the `paths` gate. The ticket writer widens the paths, never the builder |
| A refusal must carry the evidence. "Not run" three times taught the writer nothing | Step 7 shows the output of the test runner, in V1-063 |
| A script that reports success after a refusal will close work that never landed | Not enforced. Look for the merge in the history before closing a ticket |
| The first `{` in an answer is not always where the JSON starts. Workers often quote code first | `readJson` tries each `{` in turn, in V1-064 |
| "Still shows as text" let two writers expect two different texts. A ticket must give the exact text | Not enforced. The approver compares both test sets before approving |
| "The new test fails" proves nothing when the test crashed. It must fail on its assertion | Step 7 refuses a crash, in V1-066 |
| Sending a plan back makes the approver a co-author, so a small team needs a second approver or a new run | The rule is enforced. The way around it is to put the note in the ticket |
| The same mistake came back in the next run because the running factory still had the old code. A fix counts only after a restart | Not enforced. Restart after each merged fix to the factory |
| A visible test can look right and still crash. Run the tests before approving a plan, do not only read them | Step 7 refuses a crash, in V1-066 |
| A shared style can cover two kinds of element. Fixing one without naming it changes the other | V1-065 styles code blocks only |
| Changing how often a worker may retry breaks every test that lists its fake answers | Not enforced. The ticket must name those test files |
| A rule that no honest answer can meet teaches the writer to cheat. "Every new test must fail" produced a test with a wrong result | Step 7 asks for at least one failing test, in V1-067 |
| The runner prints thrown messages inside its report, so an error text can look like a verdict | `packages/test-run/reports.ts` checks the indentation, in V1-066 |
| A test the builder may not edit must pass every check the build must pass, not only run. Lint and type-check it before approval | Step 7 checks both, in V1-068 |
| A rule that a late step enforces must also bind the plan. A person approved two plans that no build could follow | Step 6 and step 10 share `isTestFile`, in V1-070 |
| Advice to a worker must be run before it is given. `assert.doesNotReject(() => call())` still crashes when the call throws at once, so the advice names an `async` function | Step 7's prompt has the working form, in V1-069 |
| After main is rebased, a worker's branch must be rebased too. If not, the ticket-paths check counts main's own commits as the worker's | Not enforced. Rebase the branch first |
| A refusal must say what to do next, not only what is wrong. "The file exists" cost three tries | Step 7 names the next action, in V1-071 |
| When the ticket says "passes today", a failure of that test on today's code proves the test is wrong | Not enforced. The approver checks it before approving |
| Compare models with the current one as a control. A result where every model fails is a fault in the bench until shown otherwise | Not enforced |
| A ticket must not ask for something the rules forbid. When a ticket changes text that a test pins, a person changes that test first, on main | The planner reports the conflict, and the approver reads the plan summary first |
| Compare workers on the same ticket through the real step before choosing one. On V1-050 and V1-059, Opus 5.5 passed both on the first try. GLM passed one on its second try and failed the other after three. Two tickets is a small sample | Settings in `services/local/env/settings.ts`, V1-072 |
| When a case involves escaping or a thrown error, put the exact text or call in the ticket. V1-041 had a wrong test until the ticket gave the exact link | Ticket review, by a person |
| A filter that says "nothing found" has only checked what its own settings turn on. Name the checks we depend on, and treat a missing one as a failure | `connectors/text-filter/model-armor/guards.test.ts`, V1-053 |
| A timeout must cover everything that is waited for, also the access token. Both cloud connectors hung forever when the token never came | A test with a token that never arrives, V1-052 and V1-053 |
