// Touch capability detection + the virtual joystick's shared movement vector.
// The joystick (DOM) writes here; the Player controller reads it. Keyboard
// input stays untouched — the vector is only consumed on touch devices.
import { isDevQA } from "./dev";

export const IS_TOUCH =
  typeof window !== "undefined" &&
  ("ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches));

// normalized: x = strafe (-1..1), z = forward (-1..1, screen-up = forward)
export const moveInput = { x: 0, z: 0 };

// Ask the game canvas to re-engage the desktop pointer lock — call from a
// click/keydown gesture (resuming from a menu). No-op on touch; if the
// browser refuses, the title scrim simply waits for a canvas click.
// In dev/QA builds, skip auto re-locking — pointer lock captures all mouse
// events to the canvas, making DOM HUD buttons (like the pause button)
// unclickable. Dev/QA builds rely on keyboard navigation and DOM clicks, not
// mouse-look. The Player canvas-click handler still engages pointer lock
// manually when the player clicks the canvas directly.
export function requestCanvasLock() {
  if (IS_TOUCH || typeof document === "undefined") return;
  if (isDevQA()) return;
  const el = document.querySelector("canvas");
  if (!el || document.pointerLockElement) return;
  try {
    const p = el.requestPointerLock?.();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch {
    /* refused — the scrim handles re-lock */
  }
}