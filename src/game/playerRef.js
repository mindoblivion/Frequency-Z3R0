// Shared player position, written by the Player controller each frame,
// read by the interaction system (avoids re-rendering React per frame).
export const playerPosition = { current: { x: 0, z: 0 } };

// Shared player movement intent, written by the Player controller each frame,
// read by the QA movement debug overlay. `dx`/`dz` is the world-space intended
// movement direction (before collision push-out). `blocked` is true when a
// collider push-out occurred this frame; `blockedX/Z` is the contact point on
// the collider's surface.
export const playerIntent = {
  dx: 0,
  dz: 0,
  moving: false,
  blocked: false,
  blockedX: 0,
  blockedZ: 0,
};