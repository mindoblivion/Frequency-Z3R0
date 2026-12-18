// Hostile raider by the highway wreck. Walks toward the player while
// engaged, back to its spawn otherwise. Combat timing lives in CombatSystem.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, getState, actions } from "@/game/store";
import { ENEMIES } from "@/game/combat";
import { playerPosition } from "@/game/playerRef";
import { actors } from "@/game/combatCamera";

export default function Raider() {
  const { flags, combat, encounter, zone } = useGame();
  const ref = useRef();
  const enemy = ENEMIES["highway-raider"];

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || zone !== "reservoir") return;
    if (combat) { g.visible = false; return; } // CombatArena owns the battle
    g.visible = true;
    if (flags.raiderDefeated) {
      g.visible = false;
      return;
    }
    // during the encounter staging, creep toward the player — closing the gap
    // for a sense of impending contact without full engagement speed
    const target = combat || encounter ? playerPosition.current : enemy.spawn;
    const dx = target.x - g.position.x;
    const dz = target.z - g.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 2.5) {
      const speed = combat ? 2.4 : encounter ? 0.8 : 1.4;
      g.position.x += (dx / d) * speed * delta;
      g.position.z += (dz / d) * speed * delta;
    }
    // square up to the player during the battle presentation, not just in combat
    if (combat || encounter) {
      g.rotation.y = Math.atan2(playerPosition.current.x - g.position.x, playerPosition.current.z - g.position.z);
    }
    // publish the live position so the cinematic combat camera can frame it
    if (combat?.enemy?.id === enemy.id) {
      actors.enemy.x = g.position.x;
      actors.enemy.z = g.position.z;
    }
  });

  if (zone !== "reservoir") return null;
  return (
    <group
      ref={ref}
      position={[enemy.spawn.x, 0, enemy.spawn.z]}
      onClick={(e) => {
        // click the raider to initiate combat — same entry point the proximity
        // trigger uses, so the encounter pipeline (BattleTransition →
        // startCombat) runs unchanged. Reachable without walking into aggro.
        e.stopPropagation();
        const st = getState();
        if (st.combat || st.encounter || st.paused || st.dialogue || st.combatResult) return;
        actions.beginEncounter(enemy);
      }}
    >
      {/* legs */}
      <mesh position={[-0.13, 0.4, 0]}>
        <boxGeometry args={[0.22, 0.8, 0.22]} />
        <meshLambertMaterial color="#4a3a2e" />
      </mesh>
      <mesh position={[0.13, 0.4, 0]}>
        <boxGeometry args={[0.22, 0.8, 0.22]} />
        <meshLambertMaterial color="#4a3a2e" />
      </mesh>
      {/* torso with scrap plate */}
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.7, 0.8, 0.4]} />
        <meshLambertMaterial color="#6a5a48" />
      </mesh>
      <mesh position={[0, 1.3, 0.22]}>
        <boxGeometry args={[0.5, 0.5, 0.06]} />
        <meshLambertMaterial color="#8a857e" />
      </mesh>
      {/* arms */}
      <mesh position={[-0.46, 1.15, 0]}>
        <boxGeometry args={[0.18, 0.7, 0.18]} />
        <meshLambertMaterial color="#5a4a3a" />
      </mesh>
      <mesh position={[0.46, 1.15, 0]}>
        <boxGeometry args={[0.18, 0.7, 0.18]} />
        <meshLambertMaterial color="#5a4a3a" />
      </mesh>
      {/* head + red bandana */}
      <mesh position={[0, 1.82, 0]}>
        <boxGeometry args={[0.34, 0.34, 0.34]} />
        <meshLambertMaterial color="#a8917a" />
      </mesh>
      <mesh position={[0, 1.94, 0.14]}>
        <boxGeometry args={[0.36, 0.12, 0.12]} />
        <meshLambertMaterial color="#b03a2e" />
      </mesh>
      {/* knife */}
      <mesh position={[0.5, 0.95, 0.25]} rotation-x={0.3}>
        <boxGeometry args={[0.06, 0.06, 0.9]} />
        <meshLambertMaterial color="#9aa0a6" />
      </mesh>
      {/* hostility marker */}
      <mesh position={[0, 2.6, 0]}>
        <octahedronGeometry args={[0.2]} />
        <meshBasicMaterial color="#e04a3a" />
      </mesh>
    </group>
  );
}