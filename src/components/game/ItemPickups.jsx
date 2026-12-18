// Consumable item pickups rendered in the world — a floating amber cache per
// pickup in the current zone. Auto-collected on proximity (same feel as
// EquipmentPickups / PerkPickups), granting the configured quantity of the
// item through the existing addItem action. Collection state lives in
// state.flags[`item_${id}`], which persists through the save snapshot — so
// collected pickups remain collected after saving and loading.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useGame, getState, actions } from "@/game/store";
import { ITEM_PICKUPS } from "@/game/items";
import { playerPosition } from "@/game/playerRef";

const PICKUP_R2 = 3.6 ** 2;
// Default cache appearance — the original amber. Used whenever an entry omits
// `visual`, so existing pickups render exactly as before.
const DEFAULT_COLOR = "#e8c547";

function Cache({ color = DEFAULT_COLOR, label }) {
  const ref = useRef();
  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 1.2;
    ref.current.position.y = 1.1 + Math.sin(Date.now() / 440) * 0.12;
  });
  return (
    <group>
      <mesh ref={ref} position={[0, 1.1, 0]}>
        <octahedronGeometry args={[0.34]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.5, 0.9, 18]} />
        <meshBasicMaterial color={color} transparent opacity={0.3} side={2} />
      </mesh>
      {label ? (
        <Html position={[0, 1.78, 0]} center style={{ pointerEvents: "none" }}>
          <span
            style={{
              fontFamily: "ui-monospace, monospace",
              fontSize: "9px",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color,
              background: "rgba(0,0,0,0.62)",
              padding: "1px 5px",
              borderRadius: "2px",
              whiteSpace: "nowrap",
              border: `1px solid ${color}`,
              pointerEvents: "none",
            }}
          >
            {label}
          </span>
        </Html>
      ) : null}
    </group>
  );
}

export default function ItemPickups() {
  const { zone, flags } = useGame();

  useFrame(() => {
    const s = getState();
    if (s.combat || s.dialogue || s.paused || s.flagMenu) return;
    const { x, z } = playerPosition.current;
    for (const p of ITEM_PICKUPS) {
      if (p.zone !== s.zone) continue;
      if (s.flags[`item_${p.id}`]) continue;
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < PICKUP_R2) {
        actions.collectItemPickup(p.id);
      }
    }
  });

  return (
    <group>
      {ITEM_PICKUPS.filter((p) => p.zone === zone && !flags[`item_${p.id}`]).map((p) => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <Cache color={p.visual?.color} label={p.visual?.label} />
        </group>
      ))}
    </group>
  );
}