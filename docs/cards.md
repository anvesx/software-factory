# Write a card

Any card with a description works. Its first word is the ticket id when it looks like `V1-100`. A card with "bug" or "fix" in its title or tags is a bug fix. Any other card is a small feature.

A card may name `Repository: owner/name` and `Branch: name`. Both are optional. Without them, the run uses the only connected repo; with several repos the run does not start and the card gets a comment. `Branch` replaces the repo's parent branch and must exist on GitHub.

To limit what a run may change, end the description with a Facts section:

```markdown
## Facts

- **Ticket id:** `V1-100`
- **Kind of work:** bug-fix
- **Blocked by:** V1-098, V1-099
- **May change only:** `services/api` and `docs/issues.md`
```

- **Kind of work** is bug-fix, test-backfill or small-feature.
- **Blocked by** is the word nothing, or ticket ids. Write the ids alone. Only the blocking card's own status counts.
- **May change only** is paths in backticks. Separate items with commas or "and".

The section may also hold Blocks and Commit on main, which are for people. Any other line in it, or text after it, is an error. A card that breaks these rules cannot start, and the terminal says why.
