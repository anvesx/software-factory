
## The plan

A person approved this plan and its tests in the factory before any code was written.

**It must**
- The total has two decimals

**Steps**
1. Round the sum
2. Show two decimals

**Choices**
- Round at the end. **Why:** One place. **Not chosen:** Round each part: errors add up

**What people asked for while planning**
- On "Steps": Round once, at the end

**Assumed**
- One currency

## Proof that it works

1. **Before the change:** the factory ran the example tests on the old code. At least one had to fail there, or the run would have stopped.
2. **After the change:** the results below are for exactly the files in this pull request.
3. **Tests the builder never saw:** 2 of 2 passed. A different AI wrote them. They stay hidden, so they are only counted here.

| Example | After the change |
|---|---|
| 0.1 and 0.2 give 0.30 | passed |
| a whole number keeps two decimals | passed |

| Factory check | Result |
|---|---|
| the change keeps the rules | passed |
| pnpm gate | passed |

## Not in this change

- Other currencies

## Which AI did what

| Work | Done by |
|---|---|
| Code | gemini-flash |
| Example tests | gemini-pro |
| Hidden tests | gemini-checker |
| Approving the plan | a person |

## What happens next

1. An AI reviewer reads this change and leaves a comment here.
2. A person with the owner role, other than the one who asked for the ticket, approves the merge: in the factory, or with an approving review here. A review counts only for the commit the factory checked.
