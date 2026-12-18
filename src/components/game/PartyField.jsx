// Companion figures that flank the player during combat, so the active
// party reads on screen from the over-the-shoulder camera. Simple posed
// blockouts with a distinct accent color per companion.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGame } from "@/game/store";
import { playerPosition } from "@/game/playerRef";
import { actors } from "@/game/combatCamera";
import { ENEMIES } from "@/game/combat";

const PALETTES = {
  tessa: { jacket: "#7a6a42", pants: "#4a4234", accent: "#35e0d2" },
  coil: { jacket: "#8a4a2e", pants: "#3f3a33", accent: "#e0a435" },
  rook: { jacket: "#4a5a6a", pants: "#3a3f45", accent: "#e06a35" },
};

// flank slots relative to the player's facing (side = strafe, fwd = ahead)
const SLOTS = [
  { side: -1.3, fwd: 0.9 },
  { side: 1.3, fwd: 0.9 },
];

function CompanionFigure({ palette }) {
  return (
    <group>
      <mesh position={[0.13, 0.4, 0]}>
        <boxGeometry args={[0.2, 0.8, 0.22]} />
        <meshLambertMaterial color={palette.pants} />
      </mesh>
      <mesh position={[-0.13, 0.4, 0]}>
        <boxGeometry args={[0.2, 0.8, 0.22]} />
        <meshLambertMaterial color={palette.pants} />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <boxGeometry args={[0.56, 0.72, 0.32]} />
        <meshLambertMaterial color={palette.jacket} />
      </mesh>
      <mesh position={[0, 1.24, 0.18]}>
        <boxGeometry args={[0.34, 0.14, 0.03]} />
        <meshBasicMaterial color={palette.accent} />
      </mesh>
      <mesh position={[0.36, 1.12, 0]}>
        <boxGeometry args={[0.15, 0.6, 0.15]} />
        <meshLambertMaterial color={palette.jacket} />
      </mesh>
      <mesh position={[-0.36, 1.12, 0]}>
        <boxGeometry args={[0.15, 0.6, 0.15]} />
        <meshLambertMaterial color={palette.jacket} />
      </mesh>
      <mesh position={[0, 1.72, 0]}>
        <boxGeometry args={[0.28, 0.3, 0.28]} />
        <meshLambertMaterial color="#a8875f" />
      </mesh>
      <mesh position={[0, 1.86, 0]}>
        <boxGeometry args={[0.32, 0.12, 0.32]} />
        <meshLambertMaterial color="#2e2a26" />
      </mesh>
    </group>
  );
}

export default function PartyField() {
  const { encounter, party } = useGame();
  const refs = [useRef(), useRef()];
  // During an encounter's battle presentation (before the combat system
  // initializes), the active party stages into formation so the crew is in
  // position when battle begins. Once combat starts, the dedicated
  // CombatArena owns the party formation, so PartyField only stages here.
  const shown = encounter
    ? (party.active || []).filter((id) => id !== "player").slice(0, 2).map((id) => ({ id }))
    : [];

  useFrame((_, delta) => {
    if (!encounter) return;
    const yaw = THREE.MathUtils.degToRad(playerPosition.current.yaw || 0);
    const fx = Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rx = -fz;
    const rz = fx;
    const k = 1 - Math.exp(-7 * delta); // slightly slower for deliberate staging

    // enemy position: the enemy's spawn during the encounter staging (it
    // creeps in from there); the CombatArena owns live positions in combat
    const enemyId = encounter?.enemyId;
    const enemyDef = enemyId ? ENEMIES[enemyId] : null;
    const enemyPos = enemyDef ? enemyDef.spawn : null;

    // forward "plant" — companions step in, then settle back as the crew locks in
    const stageElapsed = encounter ? Date.now() - encounter.startedAt : Infinity;
    const stageProg = Math.min(1, stageElapsed / 600);
    const plant = (1 - stageProg) * 0.35;

    shown.forEach((m, i) => {
      const g = refs[i].current;
      if (!g) return;
      const slot = SLOTS[i];
      const tx = playerPosition.current.x + rx * slot.side + fx * (slot.fwd + plant);
      const tz = playerPosition.current.z + rz * slot.side + fz * (slot.fwd + plant);
      // Snap to the slot on the first staging frame so companions don't appear
      // to emerge from inside the player — they assemble into formation at
      // once, then the plant step-in carries the deliberate staging motion.
      if (!g.userData.snapped) {
        g.position.x = tx;
        g.position.z = tz;
        g.userData.snapped = true;
      } else {
        g.position.x += (tx - g.position.x) * k;
        g.position.z += (tz - g.position.z) * k;
      }
      // face the enemy with a smooth shortest-path turn
      if (enemyPos) {
        const ex = enemyPos.x - g.position.x;
        const ez = enemyPos.z - g.position.z;
        const targetRot = Math.atan2(ex, ez);
        let diff = targetRot - g.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // normalize to [-π, π]
        g.rotation.y += diff * (1 - Math.exp(-10 * delta));
      } else {
        g.rotation.y = Math.PI - yaw;
      }
      // publish the live position so the cinematic combat camera can frame it
      actors.members[m.id] = { x: g.position.x, z: g.position.z };
    });
  });

  if (shown.length === 0) return null;
  const { x, z } = playerPosition.current;
  return shown.map((m, i) => (
    <group key={m.id} ref={refs[i]} position={[x, 0, z]}>
      <CompanionFigure palette={PALETTES[m.id] || PALETTES.tessa} />
    </group>
  ));
}