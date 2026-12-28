# Brief for one feature worker (act as its product manager, then its engineer)

Repo root: /Users/rachitsrivastava/Developer/devx/devx-factory/worktrees/company-os. Use absolute paths.

1. Read AGENTS.md, your tickets `docs/company-os/tickets/OS-<n>.md` (and `tickets/continued/OS-<n>.md`), and
   `~/.claude/skills/l8-code/SKILL.md`. Code to that standard.
2. As product manager: check every ticket item and its security, performance and edge-case lines against the
   code as it is now. Much is already built.
3. Build what is missing, with a test for each behaviour you add. Prefer an existing library or a module already in
   this repo over new code.
4. Write `docs/company-os/status/OS-<n>.md` (under 80 lines): one row per ticket item with done / built now /
   not built + reason, the proving file or test, and the library or existing module used.

Rules:
- Edit only your feature's files. Nine workers share this tree at once. In a shared file (contracts, services/local,
  apps/web/lib, styles) make only small targeted edits; never rewrite it, never revert another's change.
- The look must stay as the design in `company-os-ui/`. No mock data in apps/web.
- Gates: no file over 80 lines, no folder over 10 files, 30 lines per function, 4 params, complexity 8, one comment
  at the top of each file, caller above callee, inject clock and random, features never import another feature or a
  connector. Do not run `biome check --write .` on the whole repo.
- No commit, no stash, no push, no new dependency install, no change to tool or permission settings, no network
  calls to real outside services.
