# Frequency Z3R0 — license ledger

**Started:** 2026-12-18 (repo audit). Commercial-safe whitelist only:
CC0 / CC BY / MIT / Apache-2.0 / BSD / OFL / public domain / ISC / 0BSD.
MPL build-tools only, never shipped. No CC BY-NC/ND, no GPL in shipped game.

## Status: INCOMPLETE — do not ship until every row is verified

This ledger was created because the repo had no license file at all.
Rows below are flags to verify against each package's actual license
file, not verified determinations.

## Runtime assets (provenance UNVERIFIED — see docs/ASSET-INVENTORY.md)
- Title key art PNG (Base44-hosted, ~1.6 MB) — ownership/license unverified
- Intro cinematic MP4 (Base44-hosted, ~43.9 MB) — rights unverified
- Player cyborg GLB (Base44-hosted under another app ID, ~9.7 MB) — unverified
- Warden/boss GLB (Base44-hosted, ~23.2 MB) — unverified
- Wix-hosted fallback image in src/components/ui/image.jsx — replace/localize
- Google Fonts (Cinzel, Cormorant Garamond) — OFL, but bundle locally for offline
- Procedural music/ambience/VFX — original code, no external license

## Dependencies to verify (package.json, 2026-12-18)
- @base44/sdk, @base44/vite-plugin — Base44 platform packages; confirm
  license + whether they may ship in a paid standalone Android build.
  This is the single biggest licensing question in the repo.
- @stripe/react-stripe-js, @stripe/stripe-js — present but no `stripe`
  usage found in source search 2026-12-18; if unused, remove (also a
  Play payments-policy surface if ever wired for digital goods).
- three, @react-three/fiber, @react-three/drei, meshoptimizer — verify
  (expected MIT; meshoptimizer library itself is MIT, confirm npm pkg).
- Radix UI, React, Vite, Tailwind, lucide-react, framer-motion, etc. —
  expected MIT/ISC; verify each + transitive deps before listing.
- jspdf, html2canvas, recharts, leaflet (react-leaflet) — verify;
  check whether actually used in the game route, remove if dead weight.

## Verification method before Play listing
Run a license scan over the installed tree (e.g. `npx license-checker
--production --summary`) from a clean `npm ci`, record every non-whitelist
license here with disposition (remove/replace/build-only), and archive
provenance evidence for the four Base44-hosted runtime assets.
