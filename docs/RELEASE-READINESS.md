# Frequency Z3R0 — Release Readiness

**Last reviewed:** 2026-12-20  
**Repository:** mindoblivion/Frequency-Z3R0  
**Base44 source app:** 6aa896808963e897bf513ee0

## Engineering baseline

- 273 tracked project files imported from the Base44 source tree, plus the repository README.
- The generated `buildtmp/` directory (54 files, approximately 66.3 MB) was excluded from the source import. It contains intermediate model-generation/build outputs and should be regenerated or selectively promoted only after determining which artifacts are runtime dependencies.
- Base44 sandbox: `npm run lint` passed and `npm run build` passed on 2026-12-18.
- `GameSave` entity has owner-only create/read/update/delete rules using the platform-stamped `created_by_id`.
- `.github/workflows/quality.yml` runs on push to main, on pull requests, and manually: `npm ci`, `npm test` (music + persistence smoke), lint, build, and `npm audit`. It does not run typecheck (known-failing; see AUTH-SCAFFOLD-AND-TYPECHECK-AUDIT.md).
- Automated coverage is `tests/music-smoke.mjs` plus `tests/persistence-smoke.mjs`. No gameplay-loop, quest-to-boss-to-ending, or backend integration suite has been verified yet.

## Release gates

| Gate | Status | Evidence / next action |
|---|---|---|
| Source imported | Complete | 273 project files imported; compare tree against Base44 and preserve excluded generated outputs separately. |
| Lint | Pass in Base44; in `quality.yml` | Confirm latest Actions run and record link; check results unreadable via integration at Dec 20 review, not claimed green here. |
| Production web build | Pass in Base44; in `quality.yml` | Confirm latest Actions run, inspect bundle output, record link. |
| Game completeness | In progress | Play through full quest/ending paths, party systems, survival loop, and timed-defense loop; identify progression dead ends and missing content. |
| Save integrity | Partially reviewed | RLS is owner-scoped; add save schema validation, migration tests, corrupt-save recovery, and multi-device conflict policy. |
| Android wrapper | Not started | Choose Capacitor/native wrapper after input, rendering, audio and lifecycle review. |
| Physical-device acceptance | Not tested | Test representative Android devices, touch controls, performance, background/resume, audio focus and save persistence. |
| Production signing | Not started | No production keys created; only prepare signing custody at upload time. |
| Play Console | Not started | Establish package ID, privacy/data safety declarations, age/content rating, store listing, screenshots, feature graphic and test track. |

## Portfolio-wide creative requirements

- Distinct original 16-bit title music and in-game music, with gameplay music quieter than combat and effects.
- Procedural graphics, punchy SFX and responsive particles.
- Clear mobile touch affordances and readable combat feedback.

## Latest implementation update — December 20, 2026

- Auth-scaffold/typecheck audit recorded in [AUTH-SCAFFOLD-AND-TYPECHECK-AUDIT.md](AUTH-SCAFFOLD-AND-TYPECHECK-AUDIT.md): the Base44 auth scaffold is live code (provider + auth routes + cloud `GameSave` when signed in), which contradicts the no-accounts privacy stance. Owner decision pending: delete the scaffold (offline) or keep accounts with full disclosure. Interim privacy wording corrected Dec 20.
- Wave-3 Blender assets staged as a zip under `staged-assets/` with README/license addendum (fd425c3); not wired into the game.

## Earlier implementation update — December 18, 2026

- Added original procedural chiptune title and exploration themes using Web Audio. The Music and Master settings control the mix; the title theme waits for the intro cinematic to finish; combat ducks the gameplay theme below SFX.
- A clean lockfile reinstall (`npm ci --ignore-scripts --prefer-offline`) succeeded in the Base44 sandbox. `npm run test:music`, `npm run lint`, and `npm run build` passed. `npm audit --audit-level=low` reports zero vulnerabilities after removing unused `react-quill-new`/`zod` dependencies, applying compatible transitive updates, and upgrading React Router to 7.18.8; the app's declarative routing API still builds. A Base44 checkpoint was created. A clean GitHub Actions run was still outstanding at that date (the quality workflow was widened to source changes in PR #3 on Dec 19; confirm and record its latest run); physical Android test remains outstanding.
- Hardened save fallback so an unavailable Base44 auth service falls back to the local save rather than treating an existing save as a new game. Autosave signatures now include mutable player position, survival, HP, progression and equipment state; background/pagehide events trigger a best-effort flush, and each save writes its local recovery copy before attempting the remote database. External runtime dependencies still include title art, intro video and player/Warden GLBs served from Base44 media URLs. See [ASSET-INVENTORY.md](ASSET-INVENTORY.md); localize and validate these assets before standalone Android packaging.

## Source synchronization

The GitHub repository and Base44 app are separate working copies. Changes in this repository do not automatically update Base44. Treat GitHub as the engineering source for future edits; publish or mirror changes to Base44 deliberately, then validate the live app. Never assume sync occurred without checking the resulting commit/version.
