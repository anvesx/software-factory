# OS-7 Connectors: directory and detail, backed by Pulse and GitHub

Reference: `company-os-ui/js/settings.js` (`Connectors`, `Section`, `Detail`, `Facts`), `js/catalog.js`, `css/os.css` 195-226.
Needs: OS-1 (session), OS-2 (`apps/web`, theme, settings menu). If `apps/web` differs from the paths below, amend paths first.

## Scope
- In: exactly two connectors, `pulse` and `github`. Card copy is static product text; connection state comes only from the API.
- Left out, no backend: the Popular list and all its entries, sign-in/chat/alerts/cloud/models cards, Add/Remove toggle, Added by local state,
  Auto-connect, verified tick, developer tier, "sample listing", skills, Files tab (so no tabs), rate, warn/expiry note, recent events,
  version, listed date, "Sign up" line, Show all. No disabled or "coming soon" cards.

## Shared facts
- Libraries (registry, `npm view`): next 16.5.3, react and react-dom 19.3.1, @mui/material and @mui/icons-material 9.6.0, swr 2.5.1.
- Types come from `#contracts/api/connections.ts`. No contract changes, no new tables. Keep 80 lines a file, 10 files a folder.
- `connect` = role requester and up; `manage-users` = admin. POSTs need `content-type: application/json` and `Origin` = factory origin.
- Errors are `{ error: string }`: 400 input, 401 signed out, 403 role/origin, 404 repo not yours, 409 not connected or busy,
  413 body over 64 KiB, 422 Pulse/GitHub refused, 500. A POST with no result answers `{ ok: true }`.

| Route | Sends | Answers |
|---|---|---|
| GET /api/session | - | `SessionView` (`allowed: Action[]`) |
| GET /api/connections | - | `ConnectionsView` `{ pulse: PulseLink\|null; repos: GitHubLink[]; gitHubApp: 'none'\|'ready'; canAddRepos: boolean; pulseUrls: string[]; assignments: Assignment[] }` |
| POST /api/connections/pulse/projects | `{url,token}` | `ProjectsView` `{ projects: {id,name}[] }` |
| POST /api/connections/pulse/people | `{url,token,projectId}` | `PulsePeopleView` `{ people: {id,name}[] }` |
| POST /api/connections/pulse | `{url,token,projectId,personId}` | `{ok:true}` |
| POST /api/connections/pulse/test, /pulse/drop | `{}` | `TestView` `{ok,note}`; drop `{ok:true}` |
| GET /api/connections/github/app-form (admin) | - | `AppForm` `{ action: string; manifest: string }` |
| GET /api/connections/github/start, /callback, /created (admin) | query | 303 |
| GET /api/connections/github/repos | - | `ReposView` `{ repos: (GitHubLink & {problem: string\|null})[]; installUrl: string }` |
| POST /api/connections/github | `{installationId,repositoryId}` (numbers) | `{ok:true}` |
| POST /api/connections/github/branch | `{repositoryId,branch}` | `{ok:true}` |
| POST /api/connections/github/test, /remove | `{repositoryId}` | `TestView`; remove `{ok:true}` |
| POST /api/connections/github/drop | `{}` | `{ok:true}` |

`PulseLink` = `{url,projectId,projectName,personId,personName}`; `GitHubLink` = `{installationId,repositoryId,owner,repo,parentBranch}`.

## OS-7.1 Backend: return to the connector page (P0)
Paths: `features/connections/github/**`. Library: none.
- `/callback` and `/created` redirect to `/settings/connectors/github` (today `/`). Manifest `setup_url` becomes `<origin>/settings/connectors/github`.
- Edge: an App created earlier keeps `setup_url` `/`; do not migrate it. No redirect target is ever read from the query.
- Accept: route tests assert the three addresses; wrong, old or other-user `state` still answers 403 and saves nothing.

## OS-7.2 Frontend/security: same origin and CSP (P0)
Paths: `apps/web/next.config.ts`, its test. Library: next. Coordinate with OS-2, which owns this file.
- Rewrite `/api/:path*` and `/auth/:path*` to the backend. Backend `origin` is the public web origin, or POSTs and both OAuth callbacks fail.
- HTML from Next no longer gets `services/api/server.ts` headers. Send CSP with `form-action 'self' https://github.com`,
  `frame-ancestors 'none'`, plus `nosniff`. OS-2 owns `script-src` (Next needs a nonce or hash). Do not loosen `form-action`.
- Performance: check Next 16.5.3's rewrite timeout in its source; Pulse save can outlast 30 s (several 15 s calls), so raise it if needed.
- Accept: header test on a built app; through the rewrite, a POST succeeds and `/api/connections/github/start` reaches the browser as 303.

## OS-7.3 Frontend: data and catalog (P0)
Paths: `apps/web/lib/connectors/**`. Library: swr.
- `catalog.ts`: `{ id: 'pulse'|'github'; name; by; about; reads: string[]; writes: string[] }` for both. Pulse reads projects,
  people, assigned cards; writes card status, comments, attachments. GitHub text matches `manifest.ts` permissions.
- Typed `get`/`post` per the table (same origin, no token in URL), throwing the server's `error` text. `useConnections()`.
- `isConnected`: pulse `view.pulse !== null`; github `view.repos.length > 0`.
- Performance: one shared key for `/api/connections`; refetch on focus and every 15 s on a detail page, paused while a form is open.
- Accept: `node --test` covers isConnected, error text, 401 to sign-in, and `{ok:true}` handling.

## OS-7.4 Frontend: directory `/settings/connectors` (P0)
Paths: `apps/web/app/settings/connectors/page.tsx`, `apps/web/components/connectors/**`. Library: MUI (`GitHub`, `Inbox` icons).
- One section "From your organization": two entries (icon, name, about, `Connector · By your admin`), each a real link. Chip "Connected" only when isConnected.
- Edges: loading shows no chip; failure shows the error and Retry, never "not connected"; viewer (403) sees "Your role cannot connect services."
- Accept: exactly two entries; no reference-only name (e.g. Notion, Canva) in the DOM; grid is 1 column at 360 px.

## OS-7.5 Frontend: detail `/settings/connectors/[id]` (P0)
Paths: `apps/web/app/settings/connectors/[id]/page.tsx`, `apps/web/components/connectors/**`.
- Back link "Connectors", icon, name, status chip, about; side panel: Reads, Writes. Body by id from OS-7.6 to 7.9.
- Edges: any id except `pulse`/`github` is a 404; keyboard order follows the page; side panel stacks under 860 px.
- Accept: `/settings/connectors/slack` is 404; both real ids load directly and survive reload.

Continued in [continued/OS-7.md](continued/OS-7.md).
