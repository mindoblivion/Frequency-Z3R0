# AGENTS.md

## Project Context

Frequency Z3R0 is a standalone Vite/React Three Fiber game prototype.
GitHub is the engineering source of truth. The game has **no accounts**:
the Base44 auth scaffold was deleted Dec 20, 2026 at the owner's
decision, and saves are local-storage only (`freqz3r0_save_main`).
Do not reintroduce auth, cloud saves, or Base44/Stripe dependencies
without an explicit owner decision plus matching privacy/Data-safety
disclosure.

## Key Files

- `src/`: frontend application source.
- `src/game/persistence.js`: local-only save/load + autosave.
- `vite.config.js`: Vite config (React plugin + `@` -> `src` alias).
- `.env.local`: local-only environment values; never commit secrets.

## Working Notes

- Use `npm run dev` for local development; `npm ci` first on a clean tree.
- Run the relevant checks from `package.json` before finishing code
  changes (`npm test`, `npm run lint`, `npm run build`).
- Runtime art/video/models still resolve from Base44-hosted media URLs;
  localize and verify provenance before offline/Android packaging
  (see `docs/ASSET-INVENTORY.md`).

## Shared development toolkit
Use https://github.com/mindoblivion/game-dev-toolkit and profiles/BASELINE.md.

## Project safeguards
- Protect player saves; never alter save data in testing without authorization.
- Do not claim Android/Google Play readiness from a web build alone.
- Commercial-safe licensing only; keep `LICENSES.md` current.
