# Decisions

Each row says what was chosen, why, and what would change it.

| # | Decision | Why | Change it when |
|---|---|---|---|
| 1 | TypeScript everywhere, run by Node with no build step | One language for the server, the steps and the console | A step needs a tool that only another language has |
| 2 | Fifteen step folders for sixteen states | The last state, Closed, does no work | The map gains a state |
| 3 | Version 1 takes three work types: test-backfill, bug-fix, small-feature | The third was added so that the factory can build its own tickets | The map's own list changes |
| 4 | A merge approval is tied to the change, not to the commit | When main moves, the same change gets a new commit. The approval stays valid only if the change is identical | Never without a security review |
| 5 | The person who asked may approve the plan, not the merge | One person alone must not bring a change to main. V1-103 opened up the plan, at the user's request | Never |
| 6 | The builder never sees the hidden tests, only that one failed | It would write code for the test, not for the ticket | Never |
| 7 | Tickets are Pulse cards, read from the board that each person connects (`V1-090`) | A run belongs to the person whose card it is | A second ticket system is needed |
| 8 | The local sandbox is the lock built into macOS | Docker was not running, and the lock needs nothing installed | The factory moves to Cloud Run: `V1-051` |
| 9 | One database table row holds the customer id everywhere | A second customer must not need a rewrite | Never |
| 10 | Three different Gemini models work on a ticket: one builds, one writes the visible tests and reviews, one writes the hidden tests | A model that writes both test sets repeats its own mistakes | Never fewer than three |
| 11 | Screening checks the person who started the run, not the author of the card | Pulse cards are often written by people who have no factory account | Never |

## Left out of version 1

- Jira, chat and a code index.
- Any merge without a person.
- Reminders after 4 and 24 hours of waiting.
- The share of changed lines that tests cover.
