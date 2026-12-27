**Round the total once**

| At a glance | |
|---|---|
| Ticket | V1-900: Fix the rounding in the total (bug-fix) |
| Why | People see the amount they pay |
| Size | 1 file of code, 1 test file |
| Checks | 6 of 6 passed |
| Your part | Follow "How to review this", then approve the merge in the factory |

## What changed and why

**Before:** The sum is shown as it is

**Now:** Round the total once

- changed `src/a.ts`
- added `src/a-total.test.ts` (test written by the factory before the code)

## How to review this

1. Read the code: `src/a.ts`.
2. Read the examples it had to meet: `src/a-total.test.ts`.
3. Look hardest at these risks. Each has the planner's answer:
   - A half cent goes the wrong way. **Answer:** Test 0.005
4. Ask whether the tests cover these edge cases from the plan:
   - A negative amount
5. Run the tests on your own machine:

```bash
git fetch origin factory/V1-900 && git switch --detach FETCH_HEAD
node --test --test-reporter=tap src/a-total.test.ts
```

## What the agent knew before it started

Code checked that each quote below is really in the repository.

**How the code works today**
- The total is not rounded
  - `src/a.ts:3`: `return a + b;`

**Already done by earlier work**
- Nothing found.

**Rules this change must keep**
- Money shows two decimals
  - `src/a.ts:3`: `return a + b;`

**Other places this touches**
- `src/page.ts`: Shows the rounded total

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
2. A person with the owner role, other than the one who asked for the ticket, approves the merge in the factory. Approving on GitHub does not start the merge.
