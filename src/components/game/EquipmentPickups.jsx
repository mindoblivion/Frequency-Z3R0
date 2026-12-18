// Equipment collectible caches rendered in the world — a floating teal cache
// per pickup in the current zone. Auto-collected on proximity (the existing
// perk-pickup feel), granting the equipment by registry ID through the existing
// addEquipment action. Collection state lives in state.flags[`equip_${id}`];
// owned/equipped gear lives in state.equipment. Deterministic, one-time unique.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, getState, actions } from "@/game/store";
import { EQUIP_PICKUPS } from "@/game/equipment";
import { playerPosition } from "@/game/playerRef";

const PICKUP_R2 = 3.6 ** 2;

function Cache() {
  const ref = useRef();
  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 1.1;
    ref.current.position.y = 1.1 + Math.sin(Date.now() / 420) * 0.12;
  });
  return (
    <group>
      <mesh ref={ref} position={[0, 1.1, 0]}>
        <octahedronGeometry args={[0.34]} />
        <meshBasicMaterial color="#4dd0c1" />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.5, 0.9, 18]} />
        <meshBasicMaterial color="#4dd0c1" transparent opacity={0.3} side={2} />
      </mesh>
    </group>
  );
}

export default function EquipmentPickups() {
  const { zone, flags } = useGame();

  useFrame(() => {
    const s = getState();
    if (s.combat || s.dialogue || s.paused || s.flagMenu) return;
    const { x, z } = playerPosition.current;
    for (const p of EQUIP_PICKUPS) {
      if (p.zone !== s.zone) continue;
      if (s.flags[`equip_${p.id}`]) continue;
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < PICKUP_R2) {
        actions.collectEquipment(p.item, p.id);
      }
    }
  });

  return (
    <group>
      {EQUIP_PICKUPS.filter((p) => p.zone === zone && !flags[`equip_${p.id}`]).map((p) => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <Cache />
        </group>
      ))}
    </group>
  );
}