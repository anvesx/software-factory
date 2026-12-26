# Working rules

## The order of work

1. Read the ticket, then only the files it names.
2. Write the tests from the ticket. Run them and see them fail for the right reason.
3. Write the least code that passes.
4. Run `pnpm gate <ticket id>`. Paste its real output in your report.
5. Commit on your branch. The commit title starts with the ticket id.

## Limits

- Change only the files under the ticket's `paths`. If you need another file, stop and say so.
- Build only what the ticket asks. No extra options, no "for later" code, no extra files.
- No file is longer than 80 lines. Split by job, not by line count.
- Add no dependency. Node has a test runner, HTTP, crypto and TypeScript built in.
- Do not edit `contracts/`, `tools/`, `tickets/` or another ticket's folder.
- Do not start, stop or reconfigure anything on this machine that you did not start.

## Never guess

- Before you use a function, open its types or its docs. Do not write an API from memory.
- If the ticket and the code disagree, or a fact is missing, say so in your report. Do not invent it.
- Report only what you ran. "Should work" is not a result.

## Code

- A file starts with one comment that says what it is for.
- Names carry the meaning. A comment explains why, never what.
- Pass in the clock, random values and outside systems. Never read them inside logic.
- Throw a named error for a case you do not handle. Never swallow one.
- Export plain functions. Use a class only when it holds state.
- Import other folders as `#packages/...` and your own files as `./...`, always with `.ts`.

## Tests

- A test name says the behaviour in words: `a stale save is refused`.
- A test must fail when the behaviour breaks. Break the code once by hand and check.
- Use real files, real git and real processes in a temp folder. Use the fakes in `packages/test-kit` only for ports.
- No test checks that a mock was called when it could check the result instead.
- Cover the cases the ticket lists. Do not add tests that repeat each other.
- While you work, run only your own files: `node --test path/to/your.test.ts`. `pnpm test <file>` runs the whole suite.
- Name a test `*.machine.test.ts` when it needs Postgres, a network port or its own lock. Rooms skip those.
- Every other test must pass in a room with no network: `pnpm gate --room`.
