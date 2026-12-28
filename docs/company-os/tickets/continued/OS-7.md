## OS-7.6 Frontend: connect Pulse (P0)
Paths: `apps/web/components/connectors/pulse/**`, `apps/web/lib/connectors/pulse-form.ts`.
- Steps: address (select from `pulseUrls` only), token, project, person, save. Changing address or token clears later picks.
- Security: token `type="password"`, `autocomplete="off"`, only in component state; never in SWR keys/cache, URL, storage or logs;
  cleared on save, cancel and leave. SSRF stays server side (allow list, https, `redirect: 'manual'`, 15 s); no free-text URL.
- Edges: empty lists say so; late answer for an older pick is ignored; double submit blocked; 409 busy and 422 shown in place, picks kept.
- Accept: state-logic tests for the above; after save, the token is in no DOM node, storage or later request.

## OS-7.7 Frontend: connected Pulse (P0)
Paths: as 7.6.
- Show project, person, address; assigned cards with outcome (`started`, `refused` + `reason`, `seen`, `pending`, wording as
  `apps/console/wire/connect/pulse/assignment-list.ts`); Test, Change (token asked again), Disconnect behind a confirm dialog.
- Edges: `ok:false` shows `note`; 409 busy leaves it connected. Titles render as text. Show the newest 50 cards, then "Show more".
- Accept: cancel sends nothing; confirmed disconnect removes the chip on both pages.

## OS-7.8 Frontend: GitHub setup and add repo (P0)
Paths: `apps/web/components/connectors/github/**`.
- `gitHubApp 'none'`: admin (`allowed` has `manage-users`) gets "Create the GitHub App"; others are told an admin must.
- App creation: fetch `app-form` on click, submit a real `<form method="post" action>` with field `manifest`; refuse an `action` not on `https://github.com/`.
- Sign in: plain `<a href="/api/connections/github/start">` (not `next/link`, which would prefetch a redirect).
- `canAddRepos`: fetch repos; picker disables rows with `problem` and shows why; connected ones hidden; `installUrl` linked only if on github.com.
- Edges: repos call fails (422/409): connected repos stay visible, offer "Sign in again"; none offered: show install link; 100+ repos: MUI Autocomplete.
- Accept: each state above has a test with a fake backend; POST body is two numbers; CSP does not block the manifest submit.

## OS-7.9 Frontend: connected repos (P0)
Paths: as 7.8.
- Per repo: `owner/repo`, parent branch with Save, Test, Remove. "Disconnect GitHub" (all repos) and Remove both confirm first.
- Edges: empty branch not sent; unknown branch (400) and busy (409) shown on that row; a refetch keeps a typed branch; test result stays on its row.
- Accept: a test per action and refusal; removing the last repo removes the "Connected" chip.

## OS-7.10 Security: no secret reaches the browser (P0)
Paths: `features/connections/secrets.test.ts` or a sibling test. Library: none.
- With marker values for Pulse token, grant token, client secret and private key, call every route in the table, success and failure.
- Accept: no marker in any body, header, redirect, error page or log line; test fails if `viewRoute` returns the grant.

## OS-7.11 Browser test of the whole feature (P0)
Paths: `apps/web/test/connectors.machine.test.ts`. Library: playwright-core (already present).
- Built web app, real backend, existing stand-in Pulse and GitHub. Connect Pulse, add a repo, test both, disconnect both.
- Accept: passes with zero CSP violations in the console; fake state exists only in the test.

## OS-7.12 Copy link (P1)
Paths: `apps/web/components/connectors/**`.
- Detail button copies `location.origin + pathname`; says "Copied" only after `clipboard.writeText` resolves, else shows the address.
- Accept: the copied address opens the same connector after sign-in or shows the role message.
