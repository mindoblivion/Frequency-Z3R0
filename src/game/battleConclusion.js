// Presentation-only end-of-battle sequencer. Drives the deliberate hold
// (victory/defeat lap) before the result panel reveals, and the return fade
// back to exploration. This is NOT combat or result state — the combat engine
// (victory/defeat) still sets combatResult and rewards exactly as before; this
// only sequences when the result panel appears and when the battlefield is
// released. Mirrors the mutable-runtime pattern of combatCamera/combatFx.
export const conclusion = {
  phase: "idle", // "idle" | "hold" | "result" | "return"
  outcome: null, // "victory" | "defeat"
  startedAt: 0, // hold start (ms)
  returnStartedAt: 0, // return fade start (ms)
  combatCleared: false, // endCombat + clearCombatResult already called mid-fade
};

// Hold the final battlefield composition after the final blow so the enemy
// defeat reaction and the party's victory settle play before the result panel.
export const HOLD_MS = 950;
// Return-to-exploration fade: in to opaque over the first half (hiding the
// arena unmount + camera blend), out over the second half revealing the world.
export const RETURN_FADE_MS = 520;

export function resetConclusion() {
  conclusion.phase = "idle";
  conclusion.outcome = null;
  conclusion.startedAt = 0;
  conclusion.returnStartedAt = 0;
  conclusion.combatCleared = false;
}