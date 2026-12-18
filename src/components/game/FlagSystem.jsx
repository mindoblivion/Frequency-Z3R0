// Flag proximity + first-visit activation. Each frame, finds the nearest flag
// in the current zone within interact range and publishes it as nearbyFlag
// (the InteractionSystem opens the Flag menu on E when set). The first time a
// player comes within activation range of a flag, it's activated (flag set)
// with a one-time discovery toast. Paused/combat/dialogue suppresses prompts.
import { useFrame } from "@react-three/fiber";
import { getState, actions } from "@/game/store";
import { FLAGS } from "@/game/world";
import { playerPosition } from "@/game/playerRef";

const INTERACT_R2 = 6.8 ** 2;
const ACTIVATE_R2 = 10 ** 2;

export default function FlagSystem() {
  useFrame(() => {
    const s = getState();
    if (s.combat || s.dialogue || s.paused || s.encounter) {
      if (s.nearbyFlag) actions.setNearbyFlag(null);
      return;
    }
    const { x, z } = playerPosition.current;
    let nearest = null;
    let nd = Infinity;
    for (const f of FLAGS) {
      if (f.zone !== s.zone) continue;
      const d2 = (x - f.x) ** 2 + (z - f.z) ** 2;
      if (d2 < ACTIVATE_R2 && !s.flags[f.id]) {
        actions.setFlag(f.id);
        actions.showMessage(`Flag discovered: ${f.label}. Waypoint logged in the wrist unit.`);
      }
      if (d2 < INTERACT_R2 && d2 < nd) {
        nd = d2;
        nearest = f;
      }
    }
    if ((nearest?.id ?? null) !== (s.nearbyFlag?.id ?? null)) actions.setNearbyFlag(nearest);
  });
  return null;
}