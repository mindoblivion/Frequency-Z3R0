// The Warden — Dry Gulch's boss. An abandoned industrial security machine
// still patrolling the outskirts of the settlement. Mirrors the Sentry/Raider
// overworld-figure pattern exactly: renders at its spawn, hides when defeated
// (wardenDefeated) or during combat (CombatArena owns the battle), creeps
// toward the player during the encounter staging, publishes its live position
// to `actors.enemy` when engaged so the cinematic combat camera can frame it,
// and is clickable to begin the encounter. Body only — turn/timing logic is
// engine-owned (CombatSystem + game/partyCombat).
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, getState, actions } from "@/game/store";
import { ENEMIES } from "@/game/combat";
import { playerPosition } from "@/game/playerRef";
import { actors } from "@/game/combatCamera";
import WardenModel from "@/components/game/WardenModel";

export default function Warden() {
  const { flags, combat, encounter, zone } = useGame();
  const ref = useRef();
  const enemy = ENEMIES["warden"];
  const engaged = combat?.enemy?.id === enemy.id;

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || zone !== "dryGulch") return;
    if (combat) { g.visible = false; return; } // CombatArena owns the battle
    g.visible = true;
    if (flags.wardenDefeated) {
      g.visible = false;
      return;
    }
    // during the encounter staging, creep toward the player — industrial
    // machines do not hurry, but they close the gap with deliberate steps
    const target = engaged || encounter ? playerPosition.current : enemy.spawn;
    const dx = target.x - g.position.x;
    const dz = target.z - g.position.z;
    const d = Math.hypot(dx, dz);
    if ((engaged || encounter) && d > 3) {
      const speed = engaged ? 1.4 : 0.4;
      g.position.x += (dx / d) * speed * delta;
      g.position.z += (dz / d) * speed * delta;
    }
    if (engaged || encounter) {
      g.rotation.y = Math.atan2(playerPosition.current.x - g.position.x, playerPosition.current.z - g.position.z);
    }
    if (engaged) {
      actors.enemy.x = g.position.x;
      actors.enemy.z = g.position.z;
    }
  });

  if (zone !== "dryGulch") return null;
  return (
    <group
      ref={ref}
      position={[enemy.spawn.x, 0, enemy.spawn.z]}
      onClick={(e) => {
        e.stopPropagation();
        const st = getState();
        if (st.combat || st.encounter || st.paused || st.dialogue || st.combatResult) return;
        actions.beginEncounter(enemy);
      }}
    >
      <WardenModel />
      {/* hostility marker */}
      <mesh position={[0, 3.1, 0]}>
        <octahedronGeometry args={[0.24]} />
        <meshBasicMaterial color="#e04a3a" />
      </mesh>
    </group>
  );
}