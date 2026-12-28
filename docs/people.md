# People and connections

Who may do what, and how each person connects Pulse and GitHub.

## Let people in

An admin opens **Access** and invites a person by email with a role. Someone who signs in without an invitation waits there until an admin picks a role.

| Role | May also |
|---|---|
| viewer | See every run |
| requester | Connect Pulse and GitHub, start work, answer questions |
| approver | Approve a plan, send it back, pause and stop runs |
| owner | Approve a merge |
| admin | Manage people |

Each role includes the ones above it. The person who asked for the work may approve its plan, but not its merge. So a run needs two people.

## Approve a merge on GitHub

An owner may approve the merge in the factory, or with an approving review on the pull request. The factory looks for reviews every 10 seconds. A review counts when all of these are true:

- The reviewer signed in at GitHub on the **Connectors** screen, so the factory knows whose account it is. Anyone who connected before December 27, 2026 signs in at GitHub once more.
- The reviewer has the owner role, and did not ask for the ticket.
- The review is for the commit the factory checked.

When a review does not count, the factory says why in one comment on the pull request.

## Connect Pulse and GitHub

Each person does this once, on the **Connectors** screen.

1. An admin presses **Create the GitHub App**. GitHub asks to confirm it.
2. Press **Sign in at GitHub**, install the App on a repository, pick that repository and press **Connect repository**. Add more repositories the same way, from any organisation where the App is installed.
3. Press **Connect Pulse**. Give the address and an access token, then pick the project and your own name in it.

Each repository has a parent branch: work starts from it, and pull requests go to it. It is GitHub's default branch until you change it on the same screen. A repository that a run is using cannot be changed or removed until the run ends.

Tokens are stored encrypted. The key is in `.factory/secrets.key`. Without that file, everyone connects again.

With several repositories, a card says where its work goes, on lines of its own:

```text
Repository: acme/shop
Branch: dev
```

Both lines are optional. Without `Repository`, you must have exactly one connected repository. `Branch` replaces the parent branch for this card and must exist on GitHub. A run keeps its repository and branch to the end, even if you change the connection later.

From then on, a card that is assigned to you in Pulse starts a run by itself, usually within ten seconds. Cards that were assigned before you connected are listed, but they do not start. When the pull request merges, the factory marks the card as done.

## Limit what Gemini may cost

The factory stops calling Gemini when one day's calls could cost more than **$1,000**. The day is counted in UTC, and the limit covers everyone together.

To change it, set `GEMINI_DAILY_LIMIT_USD` in `.factory/factory.env` and start the factory again. Zero stops every call.

Before each call, the factory sets aside the most that the call could cost. Afterwards it counts the real cost. Three things follow:

- A run that meets the limit fails partway, and its reason names the limit. Start it again the next day, or after you raise the limit.
- The last part of the limit can stay unused, because the next call might cost more than what is left.
- When a call breaks off, its real cost is unknown. The full amount stays counted for that day.

The limit uses [a list of prices](../services/model-door/usage/prices.ts). A model that is not on the list is refused. Your Google bill is the final word: the limit does not count fees for Google Search or for files that a call only points to.

## Set the machine cost

The factory cannot measure what the machine costs: the hardware, the electricity, the network. An admin sets it in `MACHINE_COST_USD_PER_MONTH` in `.factory/factory.env`. When it is not set, the usage page says so and does not show zero.
