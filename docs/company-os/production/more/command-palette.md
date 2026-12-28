# Command palette

## What it must have
- Keyboard-opened searchable commands, roving focus, Escape close, and role-aware actions.
- Every command must route through the same authorized action as its visible control.

## Pitfalls
- Global shortcuts fire while typing in an input.
- Command lists can expose admin navigation to unauthorized users.

## Libraries
- Repo has a custom palette in React; no command library is installed.
- Candidate/library maintenance status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Filter commands from `SessionView.allowed`; server remains the final authorization check.

## Performance
- Filter 500 commands in under 16 ms; load command data once per palette open.

## Edge cases
- IME composition, input focus, no matches, stale route, Escape, and 360 px viewport.

## L8 checklist
- [x] DONE palette surface: `apps/web/components/palette/Palette.tsx`.
- [x] DONE command builder: `apps/web/components/palette/useCommands.ts`.
- [x] DONE shell shortcut owner: `apps/web/components/shell/ShellFrame.tsx`.
- [ ] MISSING tests for input/IME shortcut suppression and focus restoration.
- [ ] MISSING role-filter test for every admin command.
