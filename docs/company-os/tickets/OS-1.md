# OS-1 Google sign-in, session, logout

## Exists (read in code)
- `services/api/sign-in/sign-in.ts`: `GET /auth/start`, `GET /auth/callback`, `POST /auth/end`. State cookie, one try each, old session ended on re-login.
- `connectors/login/google`: PKCE S256, nonce, RS256 signature, iss/aud/exp/email_verified, optional `hd` domain, 15 s timeout.
- `connectors/sessions/postgres`: random secret, only its SHA-256 stored, 12 h fixed life, disabled users rejected. Disabling a user deletes their sessions.
- `routing/router.ts`: `GET /api/session`, role check per route. `routing/posts.ts`: POST needs JSON and `Origin === origin`.
- Cookies: HttpOnly, SameSite=Lax, Path=/, Secure when origin is https (`cookies.ts`).

## Missing
- `apps/web` holds only `package.json` (`company-os-web`, dev and start on port 3100; added while this was written). Root tooling does not handle Next or `.tsx`.
- `origin` is hard-coded to `http://localhost:<port>` (`services/local/server/up.ts`). Behind a public URL, the redirect URI, Secure flag and Origin check are all wrong.
- Refusals are a backend HTML page titled "Software Factory" (`error-page.ts`), not the design's screen.
- Expired session rows are never deleted. Google's keys are fetched on every sign-in.

## Left out of the design (no data, or demo only)
- Sample-account picker, Groups check, four-check list, `acme.example` domain text. Show "Sign in with your company account".
- Profile page and where the Log out button sits belong to OS-8 and OS-2. OS-1 ships `useSession()` and `<SignOutButton/>`.

## API (unchanged; types from `contracts/api/console.ts`)
```ts
// GET /api/session -> 200, signed in or not
type SessionView = { me: Me | null; waiting: string | null; allowed: Action[]; signInAs: string[] };
type Me = { id: string; email: string; name: string; role: 'viewer'|'requester'|'approver'|'owner'|'admin' };
// GET /auth/start[?as=email] -> 302 to Google; sets factory_try (600 s)
// GET /auth/callback?code&state (or ?error) -> 302 '/', sets factory_session (43200 s); refusal 403/409 HTML
// POST /auth/end  Content-Type: application/json, same Origin, body {} -> 200 {ok:true}; else 403 {error:string}
// Other /api/* without a session -> 401 {error:string}
```
Order: 1.1 and 1.2 in parallel; then 1.3, 1.4, 1.5, 1.6 (all P0). Then 1.7, 1.8, 1.9, 1.10 (P1).

## OS-1.1 Public origin setting (backend, P0)
- Paths: `services/local/env/` (factory-env, env-checks and their tests), `services/local/server/up.ts`, `.env.example`, `README.md`. Library: none.
- Add `FactoryEnv.publicOrigin?: string` from `PUBLIC_ORIGIN`. Default stays `http://localhost:<port>`. With the web app, set it to `http://localhost:3100`.
- Security: accept only a bare origin; https unless host is localhost/127.0.0.1. An https origin requires `GOOGLE_DOMAIN`.
- Edges: trailing slash is normalised; path, query or user info is refused with `BadFactoryEnv` naming the setting.
- Performance: read once at start.
- Accept: with `PUBLIC_ORIGIN=https://os.test`, redirect_uri is `https://os.test/auth/callback`, cookies have Secure, a POST from another origin gets 403. Each bad value refuses to start.

## OS-1.2 Tooling accepts apps/web (P0, needs a person: edits `tools/` and shared config)
- Paths: `pnpm-workspace.yaml`, `package.json`, `tsconfig.json`, `biome.json`, `config/`, `tools/repo.ts`, `.gitignore`.
- Skip `.next` in `sourceFiles()`; exclude `apps/web` from the root tsc and run its own; lint and shape `.tsx`; teach knip and dependency-cruiser the app.
- Accept: `pnpm gate` passes with a sample `.tsx` page and a built `.next`; a type error or 81-line file in `apps/web` fails it.

## OS-1.3 Web scaffold, proxy, headers (frontend, P0)
- Clash to settle first: OS-5 and OS-6 expect OS-2 to create `apps/web`. Proposal: this ticket does, and OS-2 adds the shell. Use `apps/web/features/`, not `src/`.
- Paths: `apps/web/{package.json,tsconfig.json,next.config.ts,proxy.ts,app/layout.tsx,app/providers.tsx,theme.ts}`, `pnpm-lock.yaml`. OS-2 and later build on these.
- Libraries (`npm view`, 2026-12-28): next 16.5.3, react and react-dom 19.3.1, @mui/material and @mui/material-nextjs 9.6.0, @emotion/react 11.14.0, @emotion/styled 11.14.1, @emotion/cache 11.14.0.
- `rewrites()`: `/api/:path*` and `/auth/:path*` to `FACTORY_URL` (default `http://127.0.0.1:4310`). It is fixed at build time.
- Security: nonce CSP in `proxy.ts` (passed to the Emotion cache), `frame-ancestors 'none'`, nosniff, `Referrer-Policy: same-origin`. No CORS.
- Performance: fonts self-hosted; no third-party requests.
- Edges: backend down gives a readable error, not a blank page.
- Accept: through the web origin, `/api/session` answers; `/auth/start` returns 302 with its cookie unchanged; a same-origin `POST /auth/end` returns 200; no CSP errors in the console.

## OS-1.4 Session client and sign-in screen (frontend, P0)
- Paths: `apps/web/features/session/{client.ts,use-session.ts,sign-in-card.tsx}`, `apps/web/app/signin/page.tsx`. Library: swr 2.5.1.
- `useSession(): { view?: SessionView; offline: boolean; refresh(): Promise<void> }`.
- States from the design's card (`js/shell.js`, `css/google.css`): button (a plain link to `/auth/start`), waiting for a role (email plus Sign out), offline with retry. If `signInAs` is not empty, one link per person with encoded `?as=`.
- Security: no tokens or user data in localStorage; render email as text.
- Performance: one request per page load, shared by all callers; revalidate on focus.
- Edges: already signed in goes to `/`; slow answer shows a spinner, not the button.
- Accept: each state renders from a real backend answer; keyboard reaches every control; usable at 360 px.

## OS-1.5 Route guard and sign out (frontend, P0)
- Paths: `apps/web/features/session/{require-session.tsx,sign-out.ts,sign-out-button.tsx}`, `apps/web/app/(app)/layout.tsx`, `apps/web/app/(app)/page.tsx` (placeholder; OS-2 takes both over).
- Guard: `me === null` goes to `/signin`. The backend stays the only authority.
- Sign out: POST `/auth/end`, then a full page load of `/signin`, so no cached data survives.
- Edges: failed sign-out keeps the person signed in and says so; double click sends one request; other tabs notice on focus.
- Performance: no extra request beyond 1.4.
- Accept: signed out, `/` shows no app content; after sign-out, Back shows none and the old cookie gets 401.

## OS-1.6 End-to-end auth test (P0)
- Paths: `apps/web/e2e/`. Library: playwright-core (already installed); reuse `services/local/stand-ins/google.ts` and `services/local/test-rig`.
- Security and edge cases to drive: wrong state, replayed callback, `error=access_denied`, unverified email, other domain, disabled user, no role, 12 h expiry.
- Accept: production build, stand-in Google: sign in, see the placeholder, sign out. Every case above ends with no session. Named `*.machine.test.ts`. No real Google calls.

Continued in [continued/OS-1.md](continued/OS-1.md).
