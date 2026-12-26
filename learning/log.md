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
