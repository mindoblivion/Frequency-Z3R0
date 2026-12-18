// The Administrator's sentry, watching the bunker road. Walks toward the
// player while engaged, back to its post otherwise. Turn/timing logic is
// engine-owned (CombatSystem + game/partyCombat) — this is only the body.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, getState, actions } from "@/game/store";
import { ENEMIES } from "@/game/combat";
import { playerPosition } from "@/game/playerRef";
import { actors } from "@/game/combatCamera";

export default function Sentry() {
  const { flags, combat, encounter, zone } = useGame();
  const ref = useRef();
  const enemy = ENEMIES["administrator-sentry"];
  const engaged = combat?.enemy?.id === enemy.id;

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || zone !== "reservoir") return;
    if (combat) { g.visible = false; return; } // CombatArena owns the battle
    g.visible = true;
    if (flags.sentryDefeated) {
      g.visible = false;
      return;
    }
    // during the encounter staging, creep toward the player — machines do not
    // hurry, but they do close the gap with deliberate, measured steps
    const target = engaged || encounter ? playerPosition.current : enemy.spawn;
    const dx = target.x - g.position.x;
    const dz = target.z - g.position.z;
    const d = Math.hypot(dx, dz);
    if ((engaged || encounter) && d > 3) {
      const speed = engaged ? 1.8 : 0.6;
      g.position.x += (dx / d) * speed * delta;
      g.position.z += (dz / d) * speed * delta;
    }
    // square up during the battle presentation (encounter staging) too
    if (engaged || encounter) {
      g.rotation.y = Math.atan2(playerPosition.current.x - g.position.x, playerPosition.current.z - g.position.z);
    }
    if (engaged) {
      // publish the live position so the cinematic combat camera can frame it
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
        e.stopPropagation();
        const st = getState();
        if (st.combat || st.encounter || st.paused || st.dialogue || st.combatResult) return;
        actions.beginEncounter(enemy);
      }}
    >
      {/* tripod struts */}
      <mesh position={[0.34, 0.45, 0.2]} rotation-z={0.32} rotation-x={-0.18}>
        <boxGeometry args={[0.12, 1.0, 0.12]} />
        <meshLambertMaterial color="#5a6270" />
      </mesh>
      <mesh position={[-0.34, 0.45, 0.2]} rotation-z={-0.32} rotation-x={-0.18}>
        <boxGeometry args={[0.12, 1.0, 0.12]} />
        <meshLambertMaterial color="#5a6270" />
      </mesh>
      <mesh position={[0, 0.45, -0.38]} rotation-x={0.42}>
        <boxGeometry args={[0.12, 1.0, 0.12]} />
        <meshLambertMaterial color="#5a6270" />
      </mesh>
      {/* pelvis joint */}
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.18, 8]} />
        <meshLambertMaterial color="#3a3f48" />
      </mesh>
      {/* torso */}
      <mesh position={[0, 1.32, 0]}>
        <boxGeometry args={[0.72, 0.72, 0.44]} />
        <meshLambertMaterial color="#6a7280" />
      </mesh>
      {/* chest plate with authority stripe */}
      <mesh position={[0, 1.32, 0.23]}>
        <boxGeometry args={[0.5, 0.44, 0.05]} />
        <meshLambertMaterial color="#8a92a0" />
      </mesh>
      <mesh position={[0, 1.32, 0.27]}>
        <boxGeometry args={[0.14, 0.44, 0.02]} />
        <meshBasicMaterial color="#c9a03a" />
      </mesh>
      {/* arms */}
      <mesh position={[-0.48, 1.32, 0]}>
        <boxGeometry args={[0.18, 0.6, 0.18]} />
        <meshLambertMaterial color="#525a66" />
      </mesh>
      <mesh position={[0.48, 1.32, 0]}>
        <boxGeometry args={[0.18, 0.6, 0.18]} />
        <meshLambertMaterial color="#525a66" />
      </mesh>
      {/* ranged barrel, right arm */}
      <mesh position={[0.48, 1.12, 0.34]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.06, 0.06, 0.55, 8]} />
        <meshLambertMaterial color="#9aa0a6" />
      </mesh>
      {/* head: housing + lamp eye */}
      <mesh position={[0, 1.85, 0]}>
        <boxGeometry args={[0.36, 0.28, 0.34]} />
        <meshLambertMaterial color="#5a6270" />
      </mesh>
      <mesh position={[0, 1.85, 0.19]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshBasicMaterial color="#e04a3a" />
      </mesh>
      {/* antenna */}
      <mesh position={[0.14, 2.2, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.45, 6]} />
        <meshLambertMaterial color="#8a8a80" />
      </mesh>
      {/* hostility marker */}
      <mesh position={[0, 2.6, 0]}>
        <octahedronGeometry args={[0.2]} />
        <meshBasicMaterial color="#e04a3a" />
      </mesh>
    </group>
  );
}