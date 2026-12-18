// Reusable attack-hit response interface for the exploration Strike action.
// Each target kind registers a handler that defines what happens when the
// strike connects. Enemies use the "combat" handler (existing beginEncounter +
// ambush flow — no combat logic changes). Future world objects — breakables,
// switches, barriers — register their own kinds with onStrike handlers for
// break, activate, block, or ignore, without touching the AmbushSystem's
// input/animation/feedback pipeline.
import { actions } from "@/game/store";
import { ENEMIES } from "@/game/combat";

export const ATTACK_HANDLERS = {
  // Enemy strike → existing pre-combat flow with Opening Advantage. Routes
  // through the same beginEncounter entry point the game already uses for
  // aggro/click-triggered encounters, so combat behavior is unchanged.
  combat: {
    onStrike(target) {
      const enemy = ENEMIES[target.id];
      if (!enemy) return;
      actions.beginEncounter(enemy, { ambush: true });
    },
  },
};

// Resolve a strike by dispatching to the target kind's registered handler.
// Returns true if a handler ran, false if the kind is unknown (defensive —
// should not happen with well-formed targets).
export function resolveStrike(target) {
  const handler = ATTACK_HANDLERS[target.kind];
  if (!handler) return false;
  handler.onStrike(target);
  return true;
}

// Register a new attack-hit response handler. Future world-object modules
// call this to add their own strike behavior (break, activate, block, ignore)
// without modifying the AmbushSystem.
export function registerAttackHandler(kind, handler) {
  ATTACK_HANDLERS[kind] = handler;
}