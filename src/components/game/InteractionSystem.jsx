import { useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { getState, actions } from "@/game/store";
import { ZONES } from "@/game/world";
import { playerPosition } from "@/game/playerRef";

const dist2 = (ax, az, bx, bz) => (ax - bx) ** 2 + (az - bz) ** 2;
const ITEM_RADIUS2 = 6.8;

export default function InteractionSystem() {
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== "KeyE") return;
      const state = getState();
      if (state.combat || state.encounter || state.dialogue || state.paused || state.flagMenu) return;
      if (state.nearbyFlag) {
        document.exitPointerLock?.();
        actions.openFlagMenu(state.nearbyFlag.id);
        return;
      }
      if (!state.nearby) return;
      // free the mouse so dialogue options can be clicked
      document.exitPointerLock?.();
      actions.openDialogue(state.nearby);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useFrame(() => {
    const state = getState();
    const z = ZONES[state.zone];
    let found = null;
    if (!state.dialogue && !state.encounter) {
      const { x, z: pz } = playerPosition.current;
      for (const it of z.interactables) {
        if (dist2(x, pz, it.x, it.z) < ITEM_RADIUS2) {
          found = { kind: "interactable", ...it };
          break;
        }
      }
    }
    // Main chain kick-off: the wrist unit surges near the bunker
    if (state.zone === "reservoir" && !state.flags.mainStaticStarted && !state.tutorial?.active && !state.encounter) {
      const { x, z: pz } = playerPosition.current;
      if (dist2(x, pz, 46, -22) < 22 ** 2) {
        actions.setFlag("mainStaticStarted");
        actions.activateWristUnit();
        actions.acceptQuest("main-static");
        actions.showMessage("Static: the wrist unit surges with garbled signal. Something in the valley is counting.");
      }
    }
    actions.setNearby(found);
  });

  return null;
}