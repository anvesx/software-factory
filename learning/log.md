# What we learned

Each line is a lesson and where it now lives. A lesson that is not a rule, a test or a gate will be forgotten.

| Lesson | Now enforced by |
|---|---|
| Agents add files and options nobody asked for | Ticket `paths`, checked by `pnpm gate <id>` |
| Agents write long files | The 80-line gate |
| An agent that can edit `.git` can run code on the host later | `packages/git-room` keeps git data outside the agent's folder |
| Worker programs call many hosts at start, such as npm and GitHub | The model door allows only model hosts. Checked with all four workers |
