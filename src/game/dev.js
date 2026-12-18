// Development-only QA gate. The encounter/teleport harness is hidden from
// normal players — it activates when the app is opened with ?qa=1 in the URL,
// OR when a keyboard shortcut (backtick) toggles QA mode at runtime (so
// automated test agents that can't navigate the 3D world can still reach any
// zone and trigger encounters). No production combat logic, encounter timing,
// or transition pipeline is modified by this flag; the harness simply
// teleports the player and calls the existing actions.beginEncounter /
// actions.travel entry points.
let qaToggled = false;

export function isDevQA() {
  if (typeof window === "undefined") return false;
  if (qaToggled) return true;
  // Auto-enable in dev/preview builds (Vite dev server, import.meta.env.DEV)
  // so automated test agents can reach any zone and trigger encounters without
  // ?qa=1 or the backtick keyboard toggle. Production builds (npm run build)
  // have DEV=false, so the harness stays hidden for real players.
  if (import.meta.env && import.meta.env.DEV) return true;
  try {
    return new URLSearchParams(window.location.search).has("qa");
  } catch {
    return false;
  }
}

// Runtime QA toggle: lets automated test agents enable the encounter/teleport
// harness without loading the app with ?qa=1 (the test framework loads the
// plain URL). Called by the DevEncounterHarness keyboard shortcut (backtick).
// No production gameplay is affected.
export function enableDevQA() {
  qaToggled = true;
}

// QA panel open flag — when the DevEncounterHarness panel is open, the Player
// controller skips pointer-lock requests so the panel's buttons stay clickable
// (pointer lock captures all mouse events to the canvas, blocking DOM UI).
let _qaPanelOpen = false;
export function setQaPanelOpen(v) { _qaPanelOpen = v; }
export function isQaPanelOpen() { return _qaPanelOpen; }