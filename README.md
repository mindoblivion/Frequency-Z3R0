# Frequency Z3R0

A 3D survival and party-action RPG with exploration, party combat, timed defense, faction reputation, quests and endings, survival systems, equipment, perks, attributes, skill trees, persistent saves, crew dialogue, and procedural ambient audio.

## Project locations

- **GitHub source:** https://github.com/mindoblivion/Frequency-Z3R0
- **Live Base44 app:** https://app.base44.com/apps/6aa896808963e897bf513ee0/editor/preview

The game source has been imported from the Base44 app into this repository. The Base44 app remains the live playable deployment; source changes made in this repository are not automatically synchronized back to Base44. Keep the two environments deliberately aligned when publishing.

## Local development

```bash
npm ci
npm run dev
```

## Validation

```bash
npm test
npm run lint
npm run build
npm audit --audit-level=low
```

`npm test` runs the music and persistence smoke suites. `npm run
typecheck` exists but is known-failing and not yet in the CI gate; see
[docs/AUTH-SCAFFOLD-AND-TYPECHECK-AUDIT.md](docs/AUTH-SCAFFOLD-AND-TYPECHECK-AUDIT.md).
Release state and gates: [RELEASE_AUDIT.md](RELEASE_AUDIT.md) and
[docs/RELEASE-READINESS.md](docs/RELEASE-READINESS.md). CI
(`.github/workflows/quality.yml`) runs `npm ci`, test, lint, build and audit
on source-changing pushes/PRs; docs-only changes do not trigger it.

Baseline on 2026-12-18: Base44 sandbox lint and production build passed. Repository import includes 273 tracked project files plus this README. Generated `buildtmp/` artifacts (about 66 MB) were intentionally excluded; regenerate them from their source tools when needed.

## Current release status

This is a substantial playable prototype, not yet an Android/Google Play release candidate. Android packaging, app identity/versioning, offline/network behavior, device performance, physical-device acceptance, production signing, store assets, and Play Console declarations still require separate work. Do not treat a web build as Android acceptance.

## Project standards

- Distinct original 16-bit title and gameplay music; keep gameplay music below combat and effects.
- Procedural graphics, punchy sound effects, and responsive particles where appropriate.
- Keep personal save records private and owner-scoped.
- Never commit credentials, signing keys, or production secrets.
- Physical-device and Play Console gates remain open until evidence is recorded.
