// Irradiated mutant — the Quiet Stretch's hostile. Distinct from the raider
// (human) and sentry (machine): a hunched, lopsided body with too many joints
// and a glowing eye. Lopes faster than a person. Combat timing/telegraphs
// come from its config in game/combat (erratic, hard to read).
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, getState, actions } from "@/game/store";
import { ENEMIES } from "@/game/combat";
import { playerPosition } from "@/game/playerRef";
import { actors } from "@/game/combatCamera";

export default function Mutant() {
  const { flags, combat, encounter, zone } = useGame();
  const ref = useRef();
  const enemy = ENEMIES["irradiated-mutant"];

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || zone !== "quietStretch") return;
    if (combat) { g.visible = false; return; } // CombatArena owns the battle
    g.visible = true;
    if (flags.mutantDefeated) {
      g.visible = false;
      return;
    }
    // during the encounter staging, lope toward the player — the mutant
    // closes in with an uneasy, predatory creep before combat begins
    const target = combat || encounter ? playerPosition.current : enemy.spawn;
    const dx = target.x - g.position.x;
    const dz = target.z - g.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 2.5) {
      const speed = combat ? 2.8 : encounter ? 1.0 : 1.6; // mutant lopes faster than a person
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

  if (zone !== "quietStretch") return null;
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
      {/* legs — uneven lengths */}
      <mesh position={[-0.16, 0.35, 0]}>
        <boxGeometry args={[0.24, 0.7, 0.24]} />
        <meshLambertMaterial color="#4a5a3a" />
      </mesh>
      <mesh position={[0.14, 0.3, 0]}>
        <boxGeometry args={[0.22, 0.6, 0.22]} />
        <meshLambertMaterial color="#4a5a3a" />
      </mesh>
      {/* hunched, lopsided torso */}
      <mesh position={[0.05, 1.0, 0]} rotation-z={0.18}>
        <boxGeometry args={[0.7, 0.85, 0.45]} />
        <meshLambertMaterial color="#5a6a44" />
      </mesh>
      {/* tumor mass on the shoulder */}
      <mesh position={[0.2, 1.2, 0.18]}>
        <dodecahedronGeometry args={[0.28]} />
        <meshLambertMaterial color="#6a7a4a" flatShading />
      </mesh>
      {/* long, erratic arms */}
      <mesh position={[-0.5, 0.95, 0]} rotation-z={0.3}>
        <boxGeometry args={[0.18, 0.9, 0.18]} />
        <meshLambertMaterial color="#4f5a38" />
      </mesh>
      <mesh position={[0.55, 0.9, 0]} rotation-z={-0.25}>
        <boxGeometry args={[0.18, 0.95, 0.18]} />
        <meshLambertMaterial color="#4f5a38" />
      </mesh>
      {/* lumpen head */}
      <mesh position={[0.1, 1.6, 0]}>
        <boxGeometry args={[0.36, 0.3, 0.34]} />
        <meshLambertMaterial color="#6a7a4a" />
      </mesh>
      {/* glowing eye */}
      <mesh position={[0.18, 1.62, 0.18]}>
        <sphereGeometry args={[0.06, 6, 6]} />
        <meshBasicMaterial color="#a3e635" />
      </mesh>
      {/* hostility marker */}
      <mesh position={[0, 2.3, 0]}>
        <octahedronGeometry args={[0.2]} />
        <meshBasicMaterial color="#9a3a3a" />
      </mesh>
    </group>
  );
}