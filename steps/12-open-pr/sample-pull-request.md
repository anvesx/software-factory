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

