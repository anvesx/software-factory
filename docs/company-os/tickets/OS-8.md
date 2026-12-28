# OS-8 Settings: Appearance, Profile, link to Connectors, Log out. Owns the MUI theme.

Reference (`company-os-ui`): `js/settings.js`, `css/tokens.css`, `css/google.css`, `js/store.js` (`look`).
Needs: OS-1 (`useSession()`, `<SignOutButton/>`, CSP nonce in `proxy.ts`), OS-2.5 (shell in `app/(shell)/`), OS-7 (`/settings/connectors`).
Versions (`npm view`, 2026-12-28): next 16.5.3, react 19.3.1, @mui/material, @mui/system and @mui/material-nextjs 9.6.0, @emotion/react 11.14.0. `next/font` ships with next.

## Decisions
- **No backend ticket**: no new route, contract or table. Appearance is per browser. Profile and logout use existing routes.
- Routes used, unchanged: `GET /api/session -> SessionView` and `POST /auth/end` (`application/json`, same `Origin`, `{}`) `-> 200 {ok:true} | 403 {error:string}`.
- `SessionView = {me: Me|null; waiting: string|null; allowed: Action[]; signInAs: string[]}`, `Me = {id,email,name,role: Role}` (`contracts/api/console.ts`).
- Left out, no data: groups, avatar photo, editing name or role. Also left out: the Connectors page itself (OS-7), Arabic fonts.

## Clashes to settle first
- `apps/web/theme/theme.ts` and `app/layout.tsx` already exist (two schemes, Roboto Flex). OS-8.1 to 8.3 replace that look. OS-1.3 names `apps/web/theme.ts`: use `theme/`.
- OS-7 puts pages in `app/settings/`. They must sit in `app/(shell)/settings/` to get the shell. Amend OS-7.4 and 7.5.
- `pnpm gate` reads `tickets/**/<id>.md`; these live in `docs/company-os/`. A person copies them or changes `tools/repo.ts`. OS-1.2 must land first.
- Node tests cannot load `.tsx`: keep logic and palette data in `.ts`; test screens with playwright-core in `*.machine.test.ts`.

## Shared types (`apps/web/theme/look.ts`)
```ts
type SchemeId = 'light'|'dark'|'classic'|'classic-dark'|'sand'|'ocean'|'forest'|'lavender'|'graphite'|'midnight'|'oled'|'contrast'; // light, dark = Google
type ThemeChoice = SchemeId | 'system';                      // system = Google light or dark, from the OS
type Density = 'compact'|'cozy'|'spacious';                  // default cozy
type Font = 'google'|'inter'|'system'|'serif'|'mono';        // default google
type Look = { density: Density; font: Font };                // cookie os_look="cozy.google"
```

## OS-8.1 Theme with Google light and dark (frontend, P0)
paths: apps/web/theme
- MUI `createTheme({cssVariables:{colorSchemeSelector:'class'}, colorSchemes})`. Each file at most 80 lines, one palette data file per scheme group.
- Colours come from `google.css`: bg, surface, ink, ink-2, line, accent, selected, success, warn, danger. No other ticket writes a hex colour.
- Also move over the Google type sizes, radii (8/12/16), pill buttons and 2px focus ring. `shape.borderRadius` 12.
- A11y: text on its background at least 4.5:1, focus ring and control borders at least 3:1. `prefers-reduced-motion` turns transitions off.
- Accept: a node test computes the contrast of every text/background pair in every scheme and fails below 4.5.

## OS-8.2 Fonts, density and font settings (frontend, P0)
paths: apps/web/app/layout.tsx, apps/web/app/providers.tsx, apps/web/theme, apps/web/next.config.ts
- `next/font/google`: `Google_Sans` (preloaded), `Inter` and `Source_Serif_4` (`preload:false`), `display:'swap'`, latin and latin-ext, each with its own CSS variable.
- `data-font` picks `--font-sans`; system and mono are OS stacks. `data-density` sets `--bubble-pad-y/x`, `--bubble-gap`, `--group-gap` with the values in `tokens.css`; OS-3 reads them.
- `parseLook(value: string|undefined): Look`: unknown, missing or malformed parts become the default. The server layout reads `cookies()` and renders both `data-` attributes.
- Performance and security: no request to Google from the browser. Font files are fetched at build time, so the build needs network. Cookie text never reaches HTML unparsed.
- Accept: `parseLook` tests for `undefined`, `""`, `"x.y"`, `"compact"`, `"<script>.mono"`; with cookie `compact.serif` the raw HTML already carries both attributes.

## OS-8.3 No theme flash (frontend, P0)
paths: apps/web/app/layout.tsx, apps/web/app/providers.tsx
- `<InitColorSchemeScript attribute="class" defaultMode="system" nonce={nonce}/>` first in `<body>`; `<html suppressHydrationWarning>`.
- `ThemeProvider` gets the same `defaultMode` and `disableTransitionOnChange`. The nonce (OS-1.3 `proxy.ts`) also goes to the Emotion cache.
- Edges: storage blocked or holding an unknown name renders Google light without an error. A first visit follows the OS.
- Accept (playwright, production build): store dark, block all JS bundles (inline script still runs), reload: `html` has class `dark` and the body is `#131314`. Zero CSP violations.

## OS-8.4 Settings layout and menu (frontend, P0)
paths: apps/web/app/(shell)/settings, apps/web/components/settings
- `/settings` redirects to `/settings/appearance`. `settings/layout.tsx`: `<nav aria-label="Settings">` with links Appearance, Profile, Connectors (`/settings/connectors`), then OS-1 `<SignOutButton/>` "Log out".
- MUI `List` + `next/link`; the current page has `aria-current="page"` (also on `/settings/connectors/github`). At 860px and below the menu is a horizontal row.
- Security: logout is that button only (POST, then full load of `/signin`); never a GET link. Signed-out people are stopped by the OS-1 guard.
- Edges: failed logout stays signed in and shows the error in `role="alert"`; a double click sends one request. Appearance choices survive logout (no personal data).
- Accept: each link works by keyboard and on direct load; after Log out, Back shows no settings and `/api/session` has `me: null`; no sideways scroll at 360px.

## OS-8.5 Appearance page: theme, density, font (frontend, P0)
paths: apps/web/app/(shell)/settings/appearance, apps/web/components/settings, apps/web/theme
- Three labelled MUI `RadioGroup`s. Theme: System, Google, Google dark. Density and Font: the values above.
- Theme: `setColorScheme({[scheme.mode]: id})` then `setMode(scheme.mode)`; System restores `{light:'light',dark:'dark'}` and `setMode('system')`. MUI keeps it in localStorage.
- Density and font: set the `data-` attribute at once and write `os_look` (`Path=/; SameSite=Lax; Max-Age=31536000`, `Secure` on https).
- Edges: `mode` is undefined before mount, so show a same-size placeholder (no wrong selection, no layout shift). Other open tabs may update on next load.
- A11y: arrow keys move within a group; each choice has a text label; selection is not shown by colour alone.
- Accept: each choice applies without reload and is still selected and applied after reload; System follows an emulated OS light/dark change.

## OS-8.6 Profile page (frontend, P0)
paths: apps/web/app/(shell)/settings/profile, apps/web/components/settings
- From `useSession()` only: initial-letter `Avatar`, name, email, role label, "Signed in with" (`signInAs` empty: Google, else Local test account). Hint: an admin changes name and role.
- States: loading skeleton, error with Retry. `me: null` is handled by the shell. A name equal to the email shows once.
- Security: render as text; store nothing. A11y: one `h1`, facts in a `dl`. A 100-character email wraps at 360px.
- Accept: a viewer and an admin each see their own values from a real backend; changing the role in the database shows after window focus.

## OS-8.7 The other ten themes (frontend, P1)
paths: apps/web/theme, apps/web/components/settings
- Add classic, classic-dark, sand, ocean, forest, lavender, graphite, midnight, oled (label "Black"), contrast (label "High contrast") from `tokens.css`; add them to the Theme group with a decorative swatch (`aria-hidden`).
- Custom schemes set `palette.mode`; check the `colorSchemes` key typing in the installed package before writing.
- Edges: a token that fails the OS-8.1 contrast test is darkened or lightened, and the change is listed in the report.
- Accept: the OS-8.1 test passes for all twelve; each survives reload with no flash; native scrollbars match its light or dark mode.
