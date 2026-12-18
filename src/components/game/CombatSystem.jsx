// Encounter driver: contact + flee checks and the frame loop that advances
// the turn engine in game/partyCombat. All shared-state writes (reputation,
// flags, hp, drops) come from each enemy's data config in game/combat.
// Zone-aware: each enemy config carries its own `zone`, so encounters are
// scoped to the zone the enemy belongs to (raider/sentry in the reservoir,
// irradiated mutant in the Quiet Stretch) — no hard-coded zone guard.
import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getState, actions } from "@/game/store";
import { ENEMIES } from "@/game/combat";
import { advanceCombat, resetTiming } from "@/game/partyCombat";
import { playerPosition } from "@/game/playerRef";

const ENCOUNTERS = Object.values(ENEMIES);

// Touching-distance proximity for exploration combat initiation. Combat never
// starts from aggro radius — only when player and enemy body radii physically
// overlap (or come within this small contact tolerance). The intentional Strike
// attack (AmbushSystem) keeps its own wider reach + facing cone; this is the
// passive contact trigger only. aggroRadius stays on enemy configs for
// awareness/behavior but no longer triggers the battle scene.
const PLAYER_BODY_RADIUS = 0.6;
const ENEMY_BODY_RADIUS_DEFAULT = 0.6;
const CONTACT_TOLERANCE = 0.15;

export default function CombatSystem() {
  const fleeOrigin = useRef(null);
  // F — initiate combat with the nearest undefeated enemy in this zone, but
  // only at touching-distance proximity (body radii + contact tolerance). The
  // Strike attack (AmbushSystem) remains the primary intentional trigger with
  // its wider reach + facing cone; this is a contact-distance fallback.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.key || "").toLowerCase() !== "f" && e.code !== "KeyF") return;
      const st = getState();
      if (st.combat || st.encounter || st.paused || st.dialogue || st.combatResult) return;
      const { x, z } = playerPosition.current;
      let nearest = null;
      let bestD = Infinity;
      for (const enemy of ENCOUNTERS) {
        if ((enemy.zone || "reservoir") !== st.zone) continue;
        if (st.flags[enemy.defeat.flag]) continue;
        const d2 = (x - enemy.spawn.x) ** 2 + (z - enemy.spawn.z) ** 2;
        if (d2 < bestD) { bestD = d2; nearest = enemy; }
      }
      if (nearest) {
        const contactRange = (nearest.bodyRadius ?? ENEMY_BODY_RADIUS_DEFAULT) + PLAYER_BODY_RADIUS + CONTACT_TOLERANCE;
        if (bestD <= contactRange ** 2) actions.beginEncounter(nearest);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useFrame(() => {
    const state = getState();
    if (state.paused) return;
    const { x, z } = playerPosition.current;

    if (state.combat) {
      if (state.combat.concluding) return; // conclusion holds the battlefield
      const def = ENEMIES[state.combat.enemy.id];
      // Flee is measured from where the player STARTED combat, not the enemy's
      // spawn — so an F-key engagement from beyond the spawn (or any entry that
      // doesn't begin inside the aggro circle) doesn't instantly count as
      // "fled." The enemy gives up only once the player moves 26+ units AWAY
      // from the fight they started.
      if (!fleeOrigin.current) fleeOrigin.current = { x, z };
      const o = fleeOrigin.current;
      const d2 = (x - o.x) ** 2 + (z - o.z) ** 2;
      if (d2 > 26 ** 2) {
        resetTiming();
        actions.endCombat();
        actions.showMessage(def.flee);
        fleeOrigin.current = null;
        return;
      }
      advanceCombat(Date.now());
      return;
    }
    fleeOrigin.current = null; // not in combat — reset the flee origin

    // a pending encounter is being staged by BattleTransition — hold off
    if (state.encounter) return;

    for (const enemy of ENCOUNTERS) {
      if ((enemy.zone || "reservoir") !== state.zone) continue;
      if (state.flags[enemy.defeat.flag]) continue;
      const d2 = (x - enemy.spawn.x) ** 2 + (z - enemy.spawn.z) ** 2;
      const contactRange = (enemy.bodyRadius ?? ENEMY_BODY_RADIUS_DEFAULT) + PLAYER_BODY_RADIUS + CONTACT_TOLERANCE;
      if (d2 < contactRange ** 2) {
        // touching-distance contact → startCombat (BattleTransition finishes entry)
        actions.beginEncounter(enemy);
        return;
      }
    }
  });

  return null;
}