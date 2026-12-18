# Frequency Z3R0 — Asset Inventory

**Reviewed:** 2026-12-18  
**Scope:** tracked source tree and explicit runtime references. This is an inventory, not a license/provenance determination.

## Runtime assets currently referenced outside the repository

| Asset | Current reference | Role | Release action |
|---|---|---|---|
| Title key art | Base44 media PNG (`6aa09cc0...`) | Full-screen title composition | Archive the original file in this repository or approved asset storage; verify dimensions, ownership and offline availability. |
| Intro cinematic | Base44 media MP4 (`aa2ef5b9...`) | Opening video | Preserve a local optimized copy, verify audio/subtitle behavior, file size and rights. |
| Player model | Base44 media GLB (`a68b25751_cybo.glb`, hosted under another app ID) | Player character | Bring the GLB and required textures/material dependencies into versioned game assets; validate licensing and loading without Base44 CDN. |
| Warden model | Base44 media GLB (`46b998408_raz.glb`) | Warden enemy | Bring the GLB and dependencies into versioned game assets; validate mobile draw calls, texture size and memory. |
| Default image fallback | Wix static PNG | Generic UI image fallback, not confirmed as core game art | Identify exact usage and replace with an owned/local fallback if it can appear in-game. |

The URLs are preserved in source files: `src/components/game/hud/TitleScreen.jsx`, `IntroVideo.jsx`, `src/components/game/PlayerModel.jsx`, `WardenModel.jsx`, and `src/components/ui/image.jsx`.

## Implemented procedural presentation

- **Music:** Original procedural 16-bit-style title and exploration tracks now synthesize through Web Audio; the title and gameplay arrangements are distinct. Music level follows the Music and Master sliders and is mixed below SFX. Combat ducks the music further. Music waits until the intro video is finished and a user gesture has unlocked audio playback.
- **Ambient audio:** Existing zone ambience is synthesized procedurally and mixed on the SFX layer.
- **Combat VFX:** Existing presentation-only impact rings, billboard flashes, vignette pulses and a capped GPU-instanced particle emitter are code-generated.

## Still missing or unverified

- No local `public/` asset directory was found in the tracked app source. Runtime reliance on Base44/Wix media URLs must be removed or explicitly retained with a tested network dependency before Android release.
- No dedicated 16-bit combat/boss variation is yet implemented; current gameplay theme continues under combat at a lower level.
- No complete, local audio asset pack is required for the current procedural music engine, but the intro video may contain its own audio and must be tested for correct handoff.
- No complete inventory of all art/animation is possible from source references alone; audit the rendered scenes and model dependencies on-device.
- Verify licenses and provenance for every imported model, image, video, font and sound before commercial release.