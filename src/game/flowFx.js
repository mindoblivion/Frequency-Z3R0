// Shared presentation helpers for the four combat Flow identities (Drifter
// Stances, Rook Overcharge, Coil Marks, Tessa Foretell). Pure visual — no
// combat state is created or mutated here; components read existing state and
// emit one-shot effects through the existing combatFx impact buffer.
import { actors } from "./combatCamera";
import { playerPosition } from "./playerRef";

export const FLOW = {
  aggressive: "#ff7a3a",
  defensive: "#3ad0c0",
  focused: "#7fe8ff",
  overcharge: "#5fd0ff",
  overchargeReady: "#d0f4ff",
  mark: "#e0a435",
  detonate: "#ff8a3a",
  foretell: "#b08fe8",
  foretellDouble: "#e0c8ff",
};

// A member's current arena position (published by CombatArena into `actors`).
// Falls back to the player's encounter spot for the protagonist.
export function memberPos(id) {
  const m = actors.members[id];
  if (m) return { x: m.x, z: m.z };
  const p = playerPosition.current;
  return { x: p.x, z: p.z };
}
export const enemyPos = () => ({ x: actors.enemy.x, z: actors.enemy.z });