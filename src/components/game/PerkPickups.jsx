// Perk collectible shards rendered in the world — a floating glowing crystal
// per pickup in the current zone. Auto-collected on proximity (the existing
// item/interactable feel), granting the Perk to the player's collection.
// Collection state lives in state.flags[`perk_${id}`]; owned perks in state.perks.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame, getState, actions } from "@/game/store";
import { PERK_PICKUPS } from "@/game/perks";
import { playerPosition } from "@/game/playerRef";

const PICKUP_R2 = 3.6 ** 2;

function Shard() {
  const ref = useRef();
  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 1.4;
    ref.current.position.y = 1.1 + Math.sin(Date.now() / 400) * 0.12;
  });
  return (
    <group>
      <mesh ref={ref} position={[0, 1.1, 0]}>
        <octahedronGeometry args={[0.34]} />
        <meshBasicMaterial color="#c58ad0" />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.5, 0.9, 18]} />
        <meshBasicMaterial color="#c58ad0" transparent opacity={0.3} side={2} />
      </mesh>
    </group>
  );
}

export default function PerkPickups() {
  const { zone, flags } = useGame();

  useFrame(() => {
    const s = getState();
    if (s.combat || s.dialogue || s.paused || s.flagMenu) return;
    const { x, z } = playerPosition.current;
    for (const p of PERK_PICKUPS) {
      if (p.zone !== s.zone) continue;
      if (s.flags[`perk_${p.id}`]) continue;
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < PICKUP_R2) {
        actions.collectPerk(p.perk, p.id);
      }
    }
  });

  return (
    <group>
      {PERK_PICKUPS.filter((p) => p.zone === zone && !flags[`perk_${p.id}`]).map((p) => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <Shard />
        </group>
      ))}
    </group>
  );
}