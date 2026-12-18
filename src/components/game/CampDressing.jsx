// Environmental dressing for the survivor camp in Dry Reservoir Valley.
// Renders around the existing campfire, camp radio, shrine, shack, and Coil NPC
// without moving or colliding with any of them. All existing interactables,
// dialogue, quests, flags, and collision remain in world.js untouched.
//
// Visual language: weathered concrete, rusted metal, faded wood, canvas tarp,
// dust — using the shared procedural material system (materials.js) for
// consistent weathering across the camp. Low-poly geometry, mobile-friendly.
import * as THREE from "three";
import { useMat } from "@/game/materials";
import { DirtBase, RimBand } from "./DetailKit";

// ── Tarp shelter: A-frame poles with sagging canvas ──────────────────
function TarpShelter({ rot = 0 }) {
  const tarp = useMat("plastic", { color: "#7a6e4a", roughness: 0.85 });
  const pole = useMat("wood", { color: "#4a3a24", roughness: 0.95 });
  const scrap = useMat("metal", { color: "#5a4a3a" });
  return (
    <group rotation-y={rot}>
      {/* Ridge pole */}
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 2.6, 5]} />
        <meshStandardMaterial {...pole} />
      </mesh>
      {/* A-frame legs — 3 pairs */}
      {[-1, 0, 1].map((i) => {
        const z = i * 1.1;
        return (
          <group key={i}>
            <mesh position={[-0.9, 0.8, z]} rotation-z={0.5} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 1.9, 5]} />
              <meshStandardMaterial {...pole} />
            </mesh>
            <mesh position={[0.9, 0.8, z]} rotation-z={-0.5} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 1.9, 5]} />
              <meshStandardMaterial {...pole} />
            </mesh>
          </group>
        );
      })}
      {/* Sagging tarp — two sloped planes with slight droop via scale */}
      <mesh position={[-0.5, 1.35, 0]} rotation-z={0.52} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.04, 2.8]} />
        <meshStandardMaterial {...tarp} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.5, 1.35, 0]} rotation-z={-0.52} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.04, 2.8]} />
        <meshStandardMaterial {...tarp} side={THREE.DoubleSide} />
      </mesh>
      {/* Back wall scrap panel */}
      <mesh position={[0, 0.7, -1.4]} castShadow receiveShadow>
        <boxGeometry args={[2, 1.2, 0.06]} />
        <meshStandardMaterial {...scrap} />
      </mesh>
      <DirtBase r={1.6} />
    </group>
  );
}

// ── Workbench: salvaged table with tools ─────────────────────────────
function Workbench({ rot = 0 }) {
  const top = useMat("wood", { color: "#6a5438" });
  const leg = useMat("metal", { color: "#4a4438" });
  const tool = useMat("metal", { color: "#3a3530" });
  return (
    <group rotation-y={rot}>
      {/* Tabletop */}
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.08, 0.7]} />
        <meshStandardMaterial {...top} />
      </mesh>
      {/* Legs */}
      {[[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.37, z]} castShadow>
          <boxGeometry args={[0.06, 0.74, 0.06]} />
          <meshStandardMaterial {...leg} />
        </mesh>
      ))}
      {/* Tool — wrench shape lying on table */}
      <mesh position={[0.2, 0.82, 0.1]} rotation-y={0.4} castShadow>
        <boxGeometry args={[0.5, 0.04, 0.06]} />
        <meshStandardMaterial {...tool} />
      </mesh>
      <mesh position={[-0.05, 0.83, 0.1]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.04, 6]} />
        <meshStandardMaterial {...tool} />
      </mesh>
      <DirtBase r={1} />
    </group>
  );
}

// ── Water jug: large plastic container ───────────────────────────────
function WaterJug({ rot = 0 }) {
  const plastic = useMat("plastic", { color: "#5a6a5a", roughness: 0.7 });
  const cap = useMat("plastic", { color: "#3a4a3a" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.4, 0.45, 0.9, 8]} />
        <meshStandardMaterial {...plastic} />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.12, 6]} />
        <meshStandardMaterial {...cap} />
      </mesh>
      <RimBand r={0.42} y={0.3} />
      <DirtBase r={0.7} />
    </group>
  );
}

// ── Crate stack: 2-3 crates piled ────────────────────────────────────
function CrateStack({ rot = 0 }) {
  const wood = useMat("wood", { color: "#7a5a30" });
  const edge = useMat("wood", { color: "#4a3210" });
  return (
    <group rotation-y={rot}>
      {/* Bottom crate */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.84, 0.06, 0.84]} />
        <meshStandardMaterial {...edge} />
      </mesh>
      {/* Top crate, offset */}
      <mesh position={[0.1, 1.2, -0.05]} rotation-y={0.2} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <mesh position={[0.1, 1.53, -0.05]} rotation-y={0.2} castShadow>
        <boxGeometry args={[0.74, 0.05, 0.74]} />
        <meshStandardMaterial {...edge} />
      </mesh>
      <DirtBase r={0.8} />
    </group>
  );
}

// ── Bedroll: rolled sleeping gear ────────────────────────────────────
function Bedroll({ rot = 0 }) {
  const fabric = useMat("plastic", { color: "#5a4a3a", roughness: 0.9 });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.9, 7]} />
        <meshStandardMaterial {...fabric} />
      </mesh>
      {/* Strap */}
      <mesh position={[0, 0.12, 0.2]} castShadow>
        <boxGeometry args={[0.42, 0.04, 0.06]} />
        <meshStandardMaterial color="#2a2218" roughness={0.8} />
      </mesh>
    </group>
  );
}

// ── Ground cables: loose wires running along the ground ──────────────
function GroundCable({ length = 4, rot = 0 }) {
  const mat = useMat("metal", { color: "#2a2520", roughness: 0.8, metalness: 0.1 });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.04, 0]} rotation-x={-Math.PI / 2} castShadow>
        <planeGeometry args={[0.08, length]} />
        <meshStandardMaterial {...mat} side={THREE.DoubleSide} />
      </mesh>
      {/* Sag points — small dark dots where cable touches ground */}
      {[-length * 0.3, length * 0.3].map((z, i) => (
        <mesh key={i} position={[0, 0.02, z]}>
          <sphereGeometry args={[0.03, 5, 5]} />
          <meshStandardMaterial color="#1a1612" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

// ── Scrap pile: small scattered metal debris ─────────────────────────
function ScrapPile({ rot = 0 }) {
  const metal = useMat("metal", { color: "#4a4038" });
  const metal2 = useMat("metal", { color: "#6a5040" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.08, 0]} rotation={[0.3, 0, 0.4]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.04, 0.3]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0.2, 0.06, 0.15]} rotation={[0.1, 0.8, 0.2]} castShadow>
        <boxGeometry args={[0.25, 0.03, 0.15]} />
        <meshStandardMaterial {...metal2} />
      </mesh>
      <mesh position={[-0.15, 0.05, 0.1]} rotation-z={0.5} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.4, 5]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <DirtBase r={0.6} color="#2e2620" />
    </group>
  );
}

// ── Faction mark: Rust Choir sigil painted on a board ────────────────
// A subtle wave-circle motif staked into the ground near the shrine.
function FactionMark({ rot = 0 }) {
  const board = useMat("wood", { color: "#5a4a36" });
  return (
    <group rotation-y={rot}>
      {/* Stake */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[0.06, 0.8, 0.06]} />
        <meshStandardMaterial {...board} />
      </mesh>
      {/* Board with painted sigil */}
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.4, 0.04]} />
        <meshStandardMaterial {...board} />
      </mesh>
      {/* Painted wave-circle motif (Rust Choir) — thin teal ring + wave line */}
      <mesh position={[0, 0.7, 0.025]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.1, 0.13, 16]} />
        <meshBasicMaterial color="#2a8a7a" side={2} transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, 0.7, 0.026]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.16, 0.03]} />
        <meshBasicMaterial color="#2a8a7a" transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

// ── Storage area: shelving unit with supplies ────────────────────────
function StorageShelf({ rot = 0 }) {
  const frame = useMat("metal", { color: "#4a4438" });
  const wood = useMat("wood", { color: "#6a5438" });
  const box = useMat("wood", { color: "#7a6240" });
  return (
    <group rotation-y={rot}>
      {/* Vertical posts */}
      {[-0.5, 0.5].map((x, i) => (
        <mesh key={i} position={[x, 0.75, 0]} castShadow>
          <boxGeometry args={[0.06, 1.5, 0.06]} />
          <meshStandardMaterial {...frame} />
        </mesh>
      ))}
      {/* Shelves */}
      {[0.3, 0.9, 1.5].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.05, 0.5]} />
          <meshStandardMaterial {...wood} />
        </mesh>
      ))}
      {/* Boxes on shelves */}
      <mesh position={[-0.2, 0.55, 0]} castShadow>
        <boxGeometry args={[0.3, 0.25, 0.3]} />
        <meshStandardMaterial {...box} />
      </mesh>
      <mesh position={[0.25, 1.15, 0]} castShadow>
        <boxGeometry args={[0.25, 0.2, 0.25]} />
        <meshStandardMaterial {...box} />
      </mesh>
      <DirtBase r={0.9} />
    </group>
  );
}

// ── Main camp dressing: positions all elements around existing props ─
// Existing camp elements (DO NOT MOVE — these are reference points only):
//   Shack:      (-42, 22)     Campfire:    (-34, 20)
//   Camp radio: (-36, 19)     Shrine:      (-31, 23)
//   Coil NPC:   (-38, 27)     Wreck:       (-38, 15)
//   Crate:      (-33, 16)     Barrel:      (-31.5, 17)
//
// Dressing is placed in gaps between existing elements, keeping all
// approach paths clear. No new colliders are added — dressing is visual only.
export default function CampDressing() {
  return (
    <group>
      {/* ── Shelters: 3 around the camp forming a loose settlement ── */}
      {/* NW of shack, tucked against the rocks */}
      <group position={[-46, 0, 18]} rotation-y={0.3}>
        <TarpShelter />
      </group>
      {/* South of campfire, between fire and Coil */}
      <group position={[-35, 0, 25.5]} rotation-y={-0.4}>
        <TarpShelter rot={0.5} />
      </group>
      {/* SE near shrine */}
      <group position={[-28, 0, 26]} rotation-y={1.2}>
        <TarpShelter rot={-0.3} />
      </group>

      {/* ── Workbenches ── */}
      {/* Near campfire — communal work area */}
      <group position={[-31, 0, 20]} rotation-y={0.6}>
        <Workbench />
      </group>
      {/* Near shack entrance — maintenance area */}
      <group position={[-44, 0, 25]} rotation-y={-0.5}>
        <Workbench rot={0.8} />
      </group>

      {/* ── Water containers ── */}
      <group position={[-40, 0, 24]}>
        <WaterJug />
      </group>
      <group position={[-44, 0, 19]} rotation-y={0.5}>
        <WaterJug rot={-0.3} />
      </group>

      {/* ── Crate stacks ── */}
      <group position={[-45, 0, 23]} rotation-y={0.2}>
        <CrateStack />
      </group>
      <group position={[-30, 0, 18]} rotation-y={-0.4}>
        <CrateStack rot={0.6} />
      </group>

      {/* ── Bedrolls near campfire and shelters ── */}
      <group position={[-35, 0, 22]} rotation-y={0.8}>
        <Bedroll />
      </group>
      <group position={[-33, 0, 21]} rotation-y={-0.3}>
        <Bedroll rot={1.2} />
      </group>
      <group position={[-46, 0, 20]} rotation-y={0.5}>
        <Bedroll rot={-0.6} />
      </group>
      <group position={[-28, 0, 24]} rotation-y={0.2}>
        <Bedroll rot={0.9} />
      </group>

      {/* ── Ground cables running from shack toward radio area ── */}
      <group position={[-40, 0, 20]} rotation-y={0.3}>
        <GroundCable length={5} />
      </group>
      <group position={[-38, 0, 18]} rotation-y={-0.1}>
        <GroundCable length={3} rot={0.8} />
      </group>

      {/* ── Scrap piles scattered around edges ── */}
      <group position={[-43, 0, 27]} rotation-y={0.4}>
        <ScrapPile />
      </group>
      <group position={[-30, 0, 26]} rotation-y={-0.6}>
        <ScrapPile rot={1.5} />
      </group>
      <group position={[-46, 0, 25]} rotation-y={0.8}>
        <ScrapPile rot={-0.5} />
      </group>
      <group position={[-33, 0, 24]} rotation-y={0.2}>
        <ScrapPile rot={2.1} />
      </group>

      {/* ── Storage shelf near shack ── */}
      <group position={[-45, 0, 21]} rotation-y={0.6}>
        <StorageShelf />
      </group>

      {/* ── Faction mark near shrine ── */}
      <group position={[-29, 0, 24]} rotation-y={-0.4}>
        <FactionMark />
      </group>
    </group>
  );
}