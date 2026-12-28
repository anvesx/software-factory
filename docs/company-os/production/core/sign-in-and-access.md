# Sign-in and access

## What it must have
- Sign in, session renewal, sign out, and role-gated routes.
- A signed-out user sees only `/signin`; the server remains the authority.

## Pitfalls
- A Next proxy changes the Origin used by POST and OAuth callbacks.
- Cached session data can reappear after sign out.

## Libraries
- Repo has Next 16.5.3, SWR 2.5.1, MUI 9.6.0; licenses: MIT in package metadata.
- Maintained status: MISSING. Web check was blocked by Exa DNS failure.

## Security
- Keep HttpOnly SameSite=Lax cookies and exact Origin POST validation.
- Never store session tokens in browser storage.

## Performance
- Share one `/api/session` fetch; revalidate on focus, target P95 under 300 ms locally.

## Edge cases
- Handle expired, disabled, domain-rejected, replayed, and role-pending sessions.

## L8 checklist
- [x] DONE Session routes and cookie controls: `services/api/sign-in/sign-in.ts`.
- [x] DONE Server action checks: `services/api/routing/router.ts`.
- [x] DONE sign-out UI: `apps/web/components/shell/SignOutButton.tsx`.
- [ ] MISSING Public-origin deployment test; `services/local/server/up.ts` still derives localhost origin.
- [ ] MISSING Browser auth journey test in `apps/web/e2e/`.
