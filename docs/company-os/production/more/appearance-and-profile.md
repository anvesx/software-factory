# Appearance and profile

## What it must have
- Theme, density, font, reduced-motion respect, and read-only current profile.
- Apply choices before paint to avoid a visible theme flash.

## Pitfalls
- Unvalidated localStorage can put unsafe values into DOM attributes.
- A profile update must be seen after session revalidation.

## Libraries
- Repo has MUI 9.6.0, Emotion, and local font packages (MIT); these already own theming.
- Maintained status: MISSING; web verification was blocked by Exa DNS failure.

## Security
- Parse allowlisted choices only; render name/email as text; persist no profile data.

## Performance
- Inline look initialization under 1 KB; no third-party font request; target zero layout shift on reload.

## Edge cases
- Storage denied, corrupt choice, system color change, 100-character email, and null session.

## L8 checklist
- [x] DONE safe defaults: `apps/web/lib/look.ts`.
- [x] DONE controls: `apps/web/components/settings/Appearance.tsx`.
- [x] DONE profile rendering: `apps/web/components/settings/Profile.tsx`.
- [ ] MISSING server-rendered theme preference; current look reads localStorage in `lib/look.ts`.
- [ ] MISSING contrast and no-flash browser tests.
