# Frequency Z3R0 — release audit

**Reviewed:** 2026-12-18; updated 2026-12-20 to reconcile CI/auth status (see below)  
**Current disposition:** playable web prototype; not an Android or Google Play release candidate.

## Verified in the Base44 source sandbox

| Check | Result |
|---|---|
| `npm test` (music + persistence smoke) | Pass |
| `npm run lint` | Pass |
| `npm run build` | Pass |
| Clean `npm ci --ignore-scripts` + `npm test` + lint + build | Pass; npm audit reported 0 vulnerabilities |
| Dependency note | npm reports deprecated `three-mesh-bvh@0.7.8` compatibility warning; review before Android packaging |
| `npm run typecheck` | Fails: broad pre-existing JS/JSX inference and React Three Fiber type diagnostics; isolate and reduce without suppressing genuine errors |
| Clean clone / `npm ci` in GitHub | `.github/workflows/quality.yml` now runs `npm ci`, `npm test`, lint, build and `npm audit` on source-changing pushes/PRs (PR #3, Dec 19); typecheck is excluded (known-failing). Check-run results are not readable through the current GitHub integration, so no CI-green claim is recorded here — verify the latest run in Actions before relying on it |
| Android packaging / AAB | Not present |
| Physical-device acceptance | Not performed |
| Play Console / production signing | Not started |

## Fix landed in this audit

The game wrote a local recovery snapshot before attempting the authenticated Base44 save, but load logic always preferred any cloud record that existed. If a cloud write failed and the player later reopened while authenticated, the older cloud record could overwrite the newer local recovery state. Snapshots now carry `savedAt`, and load selects the newer of the local and cloud copies. Legacy saves without timestamps remain compatible. Regression smoke coverage is included in `npm test`.

## External runtime assets to localize before offline Android packaging

These assets currently resolve from Base44-hosted media and must be copied into the standalone app's versioned `public/` assets (or a deliberate CDN strategy documented and tested) before an offline-capable Android build:

- Title key art PNG — approximately 1.6 MB.
- Intro cinematic MP4 — approximately 43.9 MB.
- Player cyborg GLB — approximately 9.7 MB.
- Warden/boss GLB — approximately 23.2 MB.
- Google Fonts CSS import (Cinzel and Cormorant Garamond) — external runtime dependency; bundle or define a tested offline fallback.
- One Wix-hosted image reference in the generic UI image component — verify whether it is reachable from the actual game route; remove or localize if used.

All four primary Base44 media URLs returned HTTP 200 during this review, but that proves current reachability only, not durable ownership, offline availability, or license provenance. The assets total roughly 78 MB before compression/re-encoding; assess video resolution/bitrate and model texture payloads before bundling.

## Remaining engineering gates

1. Build a focused type-check strategy: first scope `checkJs` to maintained game modules, add explicit Three/Fiber ref and camera types, and avoid broad `any` or project-wide suppressions.
2. Add automated tests for save/load migration, quest and ending progression, party combat/timed defense, inventory/equipment, and lifecycle behavior. Current automated coverage is only music and save-version selection smoke tests.
3. Confirm the latest `quality.yml` run in GitHub Actions (clean `npm ci` + test/lint/build/audit) and record its run link here; the workflow exists, but its check results could not be read through the integration during the Dec 20 review, so they are not claimed as green in this audit.
4. Localize/version the runtime art, video, models, and fonts; verify all references in the production bundle.
5. Decide Android wrapper and application ID, then add reproducible Gradle/Capacitor packaging and a non-production rehearsal build.
6. Complete physical-device acceptance for touch, safe areas, WebGL performance/thermal behavior, app background/resume, offline save recovery, audio and video playback.
7. Complete privacy/Data Safety, content rating, store artwork, production upload-key certificate matching, and Play Console closed-track checks.

## Security and save handling

- Local save and settings use browser storage only; verify quota/disabled-storage behavior on Android WebView.
- No production signing credentials belong in the repository.
- Auth direction decided Dec 20, 2026: owner chose deletion. The Base44 auth scaffold, cloud `GameSave`, and `@base44/*`/Stripe dependencies were removed; saves are local-only, matching the no-accounts privacy stance (see `docs/AUTH-SCAFFOLD-AND-TYPECHECK-AUDIT.md`).
- Wave-3 Blender assets are staged only (`staged-assets/`, fd425c3), not wired into the game.

## 2026-12-20 recheck — auth decision and CI

PR #8 (`6c4847a`) is merged: the Base44 auth scaffold, cloud-save path and related SDK/plugin/unused Stripe dependencies were removed. Saves are local-only, matching the no-accounts privacy stance. The post-change quality gate [50685576138](https://github.com/mindoblivion/Frequency-Z3R0/actions/runs/50685576138) passed. This does **not** validate the known-failing focused typecheck because `quality.yml` still does not run it.

Current v1 is still a web prototype. The repository has no `android/` wrapper or `capacitor.config.ts`, and its package manifest has no Capacitor dependencies. The release sequence remains: fix/widen the focused typecheck, add gameplay progression and save regressions, localize runtime media for offline use, then choose and implement Android packaging with a stable application ID. Do not call this Play-ready based on the web quality gate.

## 2026-12-21 mainline quality recheck

The current mainline quality gate `50686091962` on commit `b08cb4ea7393e0e6fa0d5c1440dadef5f30f18e7` completed successfully after the auth-removal merge. This confirms the configured npm tests, lint, production web build and dependency audit on main. It does not include the known-failing full TypeScript check and does not create an Android package. The app remains a web prototype until runtime media are localized, typecheck is addressed, and an Android wrapper plus physical-device acceptance are completed.


## 2026-12-21 local save selection regression coverage

PR #9 merged as `bcb100de10186b73c2f46012065e4c72f8851fe4`. The timestamp selector documentation now describes competing local snapshots rather than the removed cloud-save path. The persistence smoke suite now explicitly covers non-numeric timestamps and deterministic equal-timestamp ties. Pull-request quality run [50748375684](https://github.com/mindoblivion/Frequency-Z3R0/actions/runs/50748375684) passed `npm ci`, tests, lint, production build and low-severity dependency audit. The underlying selector behavior was not changed. Remaining release gates above are unchanged: remote media, broader typecheck, Android wrapper, gameplay/save coverage, device acceptance and Play Console work.


## 2026-12-21 offline title-card resilience

Draft PR #10 (`fix/offline-title-art-fallback`, commit `4cff23e44cc19792a24f9b808463a562804e5328`) adds a procedural CSS/grid title-card when the Base44-hosted key-art PNG fails to load, so the start controls remain available during an image-host outage or offline launch. This is a narrow fallback only: the intro video and player/Warden GLBs still use Base44-hosted URLs, and the generic Wix fallback image is external. Localize those assets and verify provenance/dependencies before claiming offline Android readiness. PR #10 is draft; no local build/test was run and it must not be merged until quality and device checks pass.


## 2026-12-21 intro-video stall protection

Draft PR #10 now also prevents a stalled Base44 intro-video request from trapping the player behind the full-screen loading overlay. `IntroVideo.jsx` gives the cinematic 15 seconds to reach a playable state, then uses the existing fade/finish path to reveal the title screen. Manual skip and normal playback are unchanged. Latest PR head: `4b6c4917367d41b8201a8c25f839bbe234e500cf`. This is source-reviewed only; no local build/test or CI run has been reported for the latest head. The player/Warden GLBs and generic Wix image fallback remain external, and Frequency Z3R0 remains web-only.


## 2026-12-21 offline title and intro resilience merged

PR #10 merged to main as `aaf9a1652acac7cb1115ef85a87123a8058345ca`. The title screen now renders a procedural CSS/grid fallback when the hosted key-art image fails. The intro cinematic also has a 15-second load timeout that advances through the existing fade path to the title if the remote video never becomes playable. The pull-request quality run [50889937410](https://github.com/mindoblivion/Frequency-Z3R0/actions/runs/50889937410) passed clean npm install, tests, lint, production build and low-severity dependency audit. This validates the configured web quality suite only; it does not validate offline playback, remote GLB availability, Android packaging or physical-device behavior. Player/Warden GLBs and the generic Wix image fallback remain external runtime dependencies.


Post-merge mainline quality run [50890124250](https://github.com/mindoblivion/Frequency-Z3R0/actions/runs/50890124250) also completed successfully on the merge commit. The configured web checks are therefore green on both the PR head and mainline merge. Offline media localization, the broad typecheck backlog, Android wrapper and device/Play gates remain outstanding.
