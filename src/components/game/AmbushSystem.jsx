// Exploration attack driver. The player can ALWAYS strike during exploration
// (KeyF / touch Strike button) — even with no enemy nearby. When the strike
// connects with a hostile enemy in range and facing cone, it triggers the
// existing pre-combat flow with the ambush flag (Opening Advantage): the party
// acts first, the enemy's opening turn is skipped, and the struck enemy starts
// wounded with a part-filled Break meter. When nothing is in range, the attack
// whiffs with no combat transition.
//
// The strike reuses the existing attack input (KeyF — the basic-attack key) and
// hooks into the shared `beginEncounter(enemy, { ambush })` entry point, so every
// enemy config (raider, sentry, anything added later) supports it for free:
// each enemy only needs its existing spawn + aggroRadius + defeat.flag.
import { useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { getState, actions } from "@/game/store";
import { ENEMIES, STRIKE_ARC } from "@/game/combat";

import { playerPosition } from "@/game/playerRef";
import { triggerStrikeFx } from "@/game/strikeFx";
import { resolveStrike } from "@/game/attackTargets";

// Player forward vector from the published yaw (degrees), matching Player.jsx:
// forward = (sin(yaw), -cos(yaw)) in world (x, z).
const forward = (yawDeg) => {
  const r = (yawDeg * Math.PI) / 180;
  return [Math.sin(r), -Math.cos(r)];
};

// Body radii for proximity-based strike activation. The player must be
// essentially within touching distance of the enemy — models nearly touching —
// before a Strike can trigger combat. This replaces the previous generous
// aggroRadius + pad calculation. Per-enemy bodyRadius can override the default
// for larger/smaller models.
const PLAYER_BODY_RADIUS = 0.6;
const ENEMY_BODY_RADIUS_DEFAULT = 0.6;
const STRIKE_TOUCH_PAD = 0.4; // small allowance so models can nearly touch without exact center overlap

// Find the hostile enemy the player is currently aiming at, if any. Eligible
// means: within touching proximity and inside the facing cone. The enemy's
// aggro status is irrelevant — a strike on any hostile enemy triggers the
// pre-combat flow with Opening Advantage (party acts first). Returns a target
// descriptor with kind: "combat" so the attack-hit response registry can
// route the strike to the enemy handler without the AmbushSystem knowing
// about combat details.
function findEnemyTarget(state) {
  const { x, z, yaw } = playerPosition.current;
  const [fx, fz] = forward(yaw);
  for (const enemy of Object.values(ENEMIES)) {
    if (!enemy.spawn || !enemy.defeat?.flag) continue;
    if ((enemy.zone || "reservoir") !== state.zone) continue; // only enemies in this zone
    if (state.flags[enemy.defeat.flag]) continue; // already beaten
    const dx = enemy.spawn.x - x;
    const dz = enemy.spawn.z - z;
    const dist = Math.hypot(dx, dz);
    const strikeRange = (enemy.bodyRadius ?? ENEMY_BODY_RADIUS_DEFAULT) + PLAYER_BODY_RADIUS + STRIKE_TOUCH_PAD;
    if (dist > strikeRange || dist < 0.2) continue;
    const dot = (dx * fx + dz * fz) / dist;
    if (dot < STRIKE_ARC) continue;
    return { id: enemy.id, name: enemy.name, kind: "combat" };
  }
  return null;
}

// Find the best attackable target in the player's strike range and facing
// cone. Checks enemies first (a hostile always wins over a world object);
// future world-object finders (breakables, switches, barriers) will be added
// here in priority order. Returns { id, name, kind } or null for a whiff.
function findStrikeTarget(state) {
  return findEnemyTarget(state);
  // future: const obj = findWorldObjectTarget(state); if (obj) return obj;
}

export default function AmbushSystem() {
  // World-space strike input — reuses the basic-attack key (F).
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== "KeyF" || e.repeat) return;
      const state = getState();
      if (state.combat || state.encounter || state.dialogue || state.paused) return;
      const target = state.strikeTarget;
      // always trigger the attack animation + swing sound (hit or whiff)
      triggerStrikeFx(!!target);
      if (!target) return; // whiff — animation plays, no combat
      // dispatch to the target's registered attack-hit handler (enemies →
      // beginEncounter with ambush; future objects → break/activate/block/ignore)
      resolveStrike(target);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Publish the current strike target so the touch Strike button can appear.
  useFrame(() => {
    const state = getState();
    if (state.combat || state.encounter || state.dialogue || state.paused) {
      if (state.strikeTarget) actions.setStrikeTarget(null);
      return;
    }
    const found = findStrikeTarget(state);
    if ((state.strikeTarget?.id ?? null) !== (found?.id ?? null)) actions.setStrikeTarget(found);
  });

  return null;
}