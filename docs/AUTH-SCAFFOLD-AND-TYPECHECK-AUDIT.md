# Frequency Z3R0 — Auth Scaffold & Typecheck Audit

**Reviewed:** 2026-12-20 (source inspection only; no local execution —
running cloned code needs the owner's execution-risk approval).
**Main:** fd425c3. **Issue:** #1 (offline-ready vertical slice).

## Finding (pre-deletion): the auth scaffold was live code, not dead weight

The privacy policy (game-privacy/frequency-zero) states the prototype
has no accounts and that Base44 components "are not used to offer
accounts". The source contradicts that today:

- `src/App.jsx` wraps the whole app in `AuthProvider` and routes
  `/login`, `/register`, `/forgot-password`, `/reset-password`, and
  `/oauth-consent` (pages in `src/pages/`, plus an unrouted `Mfa.jsx`).
- `src/lib/AuthContext.jsx` calls `base44.app.getPublicSettings()` on
  every load and `base44.auth.me()` when a token is present; an
  `auth_required` response redirects to Base44 login.
- `src/game/persistence.js` saves to the Base44 `GameSave` entity when
  authenticated (owner-scoped by `created_by_id`) and falls back to
  `localStorage` (`freqz3r0_save_main`) when unauthenticated or on
  outage. The local recovery copy is written first.
- Scaffold surface: `src/api/base44Client.js`, `src/lib/AuthContext.jsx`,
  `authMfa.js`, `authMfaFlow.js`, `authReturnTo.js`, `app-params.js`,
  `src/components/AuthLayout.jsx`, `GoogleIcon.jsx`, `MfaFlow.jsx`,
  `MfaManage.jsx`, `MfaMethodSetup.jsx`, `UserNotRegisteredError.jsx`,
  and the auth pages above. `@base44/sdk` + `@base44/vite-plugin` are
  runtime/build dependencies (analytics tracker already disabled in
  `vite.config.js` to match the no-collection stance).

## Decision (owner, Dec 20, 2026): delete the scaffold

The owner chose option 1 below. The scaffold files were deleted,
`App.jsx` unwrapped, `persistence.js` made localStorage-only, and
`@base44/sdk` + `@base44/vite-plugin` (plus unused Stripe packages)
dropped. Existing signed-in Base44 cloud saves no longer sync; the
local recovery copy (`freqz3r0_save_main`) is the save. The audit
below is retained as the record of what was removed.

## Options considered

Two coherent end states; the current middle state is the problem:

1. **Offline / no accounts** (matches the published privacy stance and
   the USA Commander precedent): delete the scaffold files above,
   unwrap `AuthProvider` in `App.jsx`, make `persistence.js`
   localStorage-only, drop `@base44/sdk` (and the vite plugin if the
   build allows), and keep cloud saves out until a deliberate,
   disclosed feature replaces them. Existing signed-in Base44 saves
   would no longer sync — acceptable only if the owner says so.
2. **Keep Base44 accounts**: keep the scaffold, and the privacy policy
   + future Data safety declaration must disclose account identifiers
   and cloud save data processed by Base44, with an account-deletion
   path. The interim privacy wording was corrected Dec 20 to describe
   the scaffold truthfully until this decision lands.

Do not ship an Android build from the current middle state.

## Typecheck state

- `npm run typecheck` = `tsc -p ./jsconfig.json`, `checkJs: true`, but
  `include` is narrow (`src/components/**/*.js`, `src/pages/**/*.jsx`,
  `src/Layout.jsx`) and `exclude` drops `src/lib`, `src/api`, and
  `src/components/ui` — so the auth scaffold and game logic under
  `src/game/**` are largely outside the checked set.
- `.github/workflows/quality.yml` runs `npm test` (music + persistence
  smoke), lint, build, and audit on push/PR — but **not** typecheck.
- Typecheck is recorded as known-failing (Dec 18 audit) and was not
  re-run for this note. Adding it to CI before it passes would only
  redden the gate; sequence is: owner approves local execution or a
  CI-only typecheck job is added as non-blocking, errors are triaged
  in maintained modules without blanket suppressions (issue #1), then
  typecheck joins the blocking gate and `include` widens to
  `src/game/**` + `src/lib/**`.
