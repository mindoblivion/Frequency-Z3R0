// Fog-of-war exploration tracker. Records the map cell the player currently
// stands in so the map panel can reveal terrain where the player has walked.
// Only writes to the store when a NEW cell is entered, so the hot path is a
// cheap array membership check — no per-frame setState.
import { useFrame } from "@react-three/fiber";
import { getState, actions } from "@/game/store";
import { playerPosition } from "@/game/playerRef";

const CELL = 3; // world units per map cell

export default function MapExplorationSystem() {
  useFrame(() => {
    const s = getState();
    if (s.combat || s.dialogue || s.paused) return;
    const { x, z } = playerPosition.current;
    const key = `${Math.round(x / CELL)},${Math.round(z / CELL)}`;
    const explored = s.explored[s.zone] || [];
    if (!explored.includes(key)) actions.markExplored(s.zone, key);
  });
  return null;
}