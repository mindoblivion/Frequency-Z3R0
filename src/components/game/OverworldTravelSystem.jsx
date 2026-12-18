// Overworld region-entrance travel. While in the overworld, walking into an
// unlocked entrance's trigger zone loads that region (the same travel action
// the in-zone exit signs use). Gated entrances are skipped until their flag is
// set. The Quiet Stretch entrance also sets quietEntered / accepts the
// "What the Rads Made" quest on first entry — the logic that previously lived
// on the in-zone ravine-mouth sign, moved here per the overworld design.
import { useFrame } from "@react-three/fiber";
import { getState, actions } from "@/game/store";
import { OVERWORLD_ENTRANCES } from "@/game/world";
import { playerPosition } from "@/game/playerRef";

const TRIGGER_R = 5;
let lastTravel = 0;

export default function OverworldTravelSystem() {
  useFrame(() => {
    const s = getState();
    if (s.paused || s.zone !== "overworld" || s.combat || s.dialogue) return;
    if (Date.now() - lastTravel < 500) return; // grace after entering the overworld
    const { x, z } = playerPosition.current;
    for (const e of OVERWORLD_ENTRANCES) {
      if (e.gate && !s.flags[e.gate]) continue; // locked — visibly blocked, not enterable
      if ((x - e.x) ** 2 + (z - e.z) ** 2 < TRIGGER_R ** 2) {
        lastTravel = Date.now();
        actions.travel(e.region, e.spawn);
        if (e.region === "quietStretch") {
          actions.setFlag("quietEntered");
          const q = getState().quests;
          if (!q.active.includes("main-mutants") && !q.completed.includes("main-mutants")) {
            actions.acceptQuest("main-mutants");
          }
        }
        actions.showMessage(`You enter ${e.label}.`);
        return;
      }
    }
  });
  return null;
}