// Shared runtime for the cinematic combat camera. `actors` carries the live
// world positions of the enemy and the party members (published by their 3D
// components each frame); `cine` tracks cut state so Player's follow rig
// knows when to hand the camera over and when to snap back to it.
export const cine = { active: false, mode: null, holdUntil: 0, requestSnap: false, requestBlend: false };
export const actors = { enemy: { x: 0, z: 0 }, members: {} };