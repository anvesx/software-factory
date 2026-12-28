## OS-1.7 Refusals on the sign-in screen (backend + frontend, P1)
- Paths: `services/api/sign-in/` (and its tests), `apps/web/app/signin/page.tsx`, `apps/web/features/session/sign-in-card.tsx` (after 1.4).
- `/auth/callback` refusal becomes `303 /signin?denied=expired|refused|disabled|conflict`. Library: none.
- Security: fixed codes only, never free text or email in the URL; log the reason without tokens. The try cookie is still cleared.
- Edges: unknown code shows the generic line. Performance: none.
- Accept: each cause lands on its own sentence with "Use another account"; no session cookie is set.

## OS-1.8 Cookie, transport and session hygiene (backend + config, P1)
- Paths: `services/api/sign-in/{cookies,sign-in}.ts` (after 1.7), `routing/router.ts`, `connectors/sessions/postgres/`, `apps/web/next.config.ts` (after 1.3).
- `__Host-` cookie names and HSTS on https only. `start()` also deletes expired rows (uses the clock passed in). Library: none.
- Edges: http localhost keeps today's names; the rename signs everyone out once.
- Performance: the delete needs an index on `expires_at` if rows pass about 10,000 (new migration).
- Accept: https cookies carry the prefix and Secure; an expired row is gone after the next sign-in; live sessions stay.

## OS-1.9 Cache Google's keys (backend, P1)
- Paths: `connectors/login/google/`, `package.json`, `pnpm-lock.yaml` (after 1.2). Library: jose 6.3.1 (`createRemoteJWKSet`; check its types for injecting `fetch`).
- Security: RS256 only; all claim checks stay. Edges: unknown `kid` refetches once, with cooldown; key fetch failure refuses.
- Accept: two sign-ins fetch keys once; existing google tests pass, including wrong algorithm and signature.

## OS-1.10 Return to the page, and expiry mid-use (frontend, P1)
- Paths: `apps/web/features/session/` (after 1.5). Library: swr.
- Any 401 goes to `/signin`, keeping the path in sessionStorage.
- Security: restore only a path starting with one `/` (not `//`, no backslash). Edges: several 401s redirect once. Performance: no polling.
- Accept: deep link, sign in, land on it; `//evil.test` lands on `/`.

## Needs a person
- One owner for the `apps/web` scaffold and one folder layout (OS-3 says `src/features`, OS-5 says `features`).
- Google Cloud: a web OAuth client with `<PUBLIC_ORIGIN>/auth/callback` (locally `http://localhost:3100/auth/callback`), consent screen type, the Workspace domain, and the public URL.
- First admin is inserted by hand (`packages/database/migrations/002-people.sql`).
- Approval to edit `tools/` (1.2). Tickets also need copies in `tickets/` with `paths:` lines for `pnpm gate <id>`.
- Rate limiting of `/auth/*` belongs at the hosting edge; hosting is not chosen. The backend listens on 127.0.0.1 only.
