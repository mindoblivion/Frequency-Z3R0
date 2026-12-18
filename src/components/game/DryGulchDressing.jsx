// Environmental dressing for Dry Gulch — a lived-in frontier trading post.
// Renders around the existing town-board, Cactus Bar, quartermaster's store,
// FC shed, campfire, and reservoir exit without moving or colliding with any
// of them. All existing interactables, dialogue, quests, flags, collision,
// and gameplay remain in world.js untouched.
//
// Visual identity (distinct from the Reservoir camp):
//   - More permanent: sheet-metal roofs, wood-frame buildings, covered porches
//   - Commercial: trading tables with goods, supply stacks, faded painted signs
//   - Industrial: utility poles with overhead cables, scrap machinery
//   - Lived-in: small residences, scattered debris, worn paths
//
// Low-poly geometry with procedural weathered materials (materials.js).
// Mobile-friendly — no colliders added, all dressing is visual only.
import * as THREE from "three";
import { useMemo } from "react";
import { useMat } from "@/game/materials";
import { DirtBase, RimBand } from "./DetailKit";
import { WaterTower } from "./Buildings";

// ── Faded sign texture: weathered wood with peeling painted text ─────
function makeSignTexture(text, bgColor) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = bgColor || "#6a5438";
  x.fillRect(0, 0, 256, 128);
  // Wood grain
  x.strokeStyle = "rgba(40,30,18,0.25)";
  x.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const y = (i / 6) * 128 + Math.random() * 6;
    x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke();
  }
  // Faded painted text — dark shadow layer + faded color layer
  x.font = "bold 40px monospace";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "rgba(40,28,16,0.35)";
  x.fillText(text, 128, 66);
  x.fillStyle = "rgba(170,140,90,0.3)";
  x.fillText(text, 128, 64);
  // Weathering spots and paint flakes
  for (let i = 0; i < 40; i++) {
    const xx = Math.random() * 256, yy = Math.random() * 128, r = 1 + Math.random() * 3;
    x.fillStyle = `rgba(40,30,20,${0.08 + Math.random() * 0.12})`;
    x.beginPath(); x.arc(xx, yy, r, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Covered porch: freestanding awning over a building entrance ──────
function CoveredPorch({ rot = 0, variant = 0 }) {
  const metalRoof = useMat("metal", { color: "#6a6058", repeat: 2 });
  const canvasRoof = useMat("plastic", { color: "#8a7a5a", roughness: 0.85 });
  const roofMat = variant === 0 ? metalRoof : canvasRoof;
  const wood = useMat("wood", { color: "#5a4a36" });
  return (
    <group rotation-y={rot}>
      {/* 4 support posts */}
      {[-1.1, 1.1].map((x) =>
        [-0.7, 0.7].map((z) => (
          <mesh key={`${x},${z}`} position={[x, 1.1, z]} castShadow>
            <boxGeometry args={[0.08, 2.2, 0.08]} />
            <meshStandardMaterial {...wood} />
          </mesh>
        ))
      )}
      {/* Slanted sheet-metal / canvas roof */}
      <mesh position={[0, 2.2, 0]} rotation-x={-0.1} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.04, 2.2]} />
        <meshStandardMaterial {...roofMat} />
      </mesh>
      {/* Roof ridge cap */}
      <mesh position={[0, 2.28, -1.05]} castShadow>
        <boxGeometry args={[2.8, 0.08, 0.1]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <DirtBase r={1.7} />
    </group>
  );
}

// ── Small residence: simpler than the main shacks, sheet-metal roof ─
function SmallResidence({ rot = 0, variant = 0 }) {
  const wallColors = ["#8a8074", "#7a6a54", "#807868"];
  const wall = useMat("concrete", { color: wallColors[variant % 3] });
  const roof = useMat("metal", { color: "#5a5048", repeat: 2 });
  const door = useMat("wood", { color: "#3e3630" });
  const frame = useMat("wood", { color: "#4a3a28" });
  return (
    <group rotation-y={rot}>
      {/* Main body */}
      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 2, 2]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      {/* Sheet-metal roof — slightly slanted */}
      <mesh position={[0, 2.2, 0]} rotation-x={0.12} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.1, 2.4]} />
        <meshStandardMaterial {...roof} />
      </mesh>
      {/* Roof edge trim */}
      <mesh position={[0, 2.15, 1.15]} castShadow>
        <boxGeometry args={[2.6, 0.06, 0.08]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      {/* Door */}
      <mesh position={[0, 0.8, 1.02]} castShadow>
        <boxGeometry args={[0.7, 1.4, 0.06]} />
        <meshStandardMaterial {...door} />
      </mesh>
      {/* Door frame */}
      <mesh position={[-0.4, 0.8, 1.02]} castShadow>
        <boxGeometry args={[0.06, 1.5, 0.08]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      <mesh position={[0.4, 0.8, 1.02]} castShadow>
        <boxGeometry args={[0.06, 1.5, 0.08]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      {/* Small window */}
      <mesh position={[0.7, 1.2, 1.02]} castShadow>
        <boxGeometry args={[0.4, 0.4, 0.04]} />
        <meshStandardMaterial color="#1a1a18" roughness={0.3} metalness={0.4} />
      </mesh>
      <DirtBase r={1.5} />
    </group>
  );
}

// ── Utility pole: wooden post with crossbar and insulators ───────────
function UtilityPole() {
  const pole = useMat("wood", { color: "#4a3a24" });
  const crossbar = useMat("wood", { color: "#3a2a1a" });
  const insulator = useMat("plastic", { color: "#5a4a3a" });
  return (
    <group>
      <mesh position={[0, 3, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 6, 6]} />
        <meshStandardMaterial {...pole} />
      </mesh>
      <mesh position={[0, 5.2, 0]} castShadow>
        <boxGeometry args={[1.4, 0.08, 0.08]} />
        <meshStandardMaterial {...crossbar} />
      </mesh>
      {[-0.6, 0, 0.6].map((x, i) => (
        <mesh key={i} position={[x, 5.35, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.15, 5]} />
          <meshStandardMaterial {...insulator} />
        </mesh>
      ))}
    </group>
  );
}

// ── Overhead cable: thin wire between two points at a given height ───
function OverheadCable({ from, to, y = 5.2 }) {
  const mat = useMat("metal", { color: "#2a2520", roughness: 0.8, metalness: 0.1 });
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.sqrt(dx * dx + dz * dz);
  const midX = (from[0] + to[0]) / 2;
  const midZ = (from[1] + to[1]) / 2;
  const angle = Math.atan2(dx, dz);
  return (
    <group position={[midX, y, midZ]} rotation-y={angle}>
      <mesh rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.012, 0.012, len, 4]} />
        <meshStandardMaterial {...mat} />
      </mesh>
    </group>
  );
}

// ── Trading table: workbench with goods displayed ───────────────────
function TradingTable({ rot = 0 }) {
  const top = useMat("wood", { color: "#6a5438" });
  const leg = useMat("metal", { color: "#4a4438" });
  const goods = useMat("wood", { color: "#7a6240" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.08, 0.8]} />
        <meshStandardMaterial {...top} />
      </mesh>
      {[[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.4, z]} castShadow>
          <boxGeometry args={[0.06, 0.8, 0.06]} />
          <meshStandardMaterial {...leg} />
        </mesh>
      ))}
      {/* Goods on table */}
      <mesh position={[-0.4, 0.9, 0]} castShadow>
        <boxGeometry args={[0.3, 0.2, 0.25]} />
        <meshStandardMaterial {...goods} />
      </mesh>
      <mesh position={[0.3, 0.92, 0.1]} castShadow>
        <boxGeometry args={[0.25, 0.25, 0.2]} />
        <meshStandardMaterial {...goods} />
      </mesh>
      <mesh position={[0.1, 0.88, -0.2]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.15, 6]} />
        <meshStandardMaterial {...leg} />
      </mesh>
      <DirtBase r={1.1} />
    </group>
  );
}

// ── Supply stack: crates and a metal drum ────────────────────────────
function SupplyStack({ rot = 0 }) {
  const wood = useMat("wood", { color: "#7a5a30" });
  const edge = useMat("wood", { color: "#4a3210" });
  const metal = useMat("metal", { color: "#5a5048" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.8, 0.9]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.94, 0.06, 0.94]} />
        <meshStandardMaterial {...edge} />
      </mesh>
      <mesh position={[0.1, 1.2, -0.05]} rotation-y={0.15} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <mesh position={[-0.1, 1.75, 0.1]} castShadow>
        <cylinderGeometry args={[0.25, 0.25, 0.5, 8]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <RimBand r={0.25} y={1.6} />
      <RimBand r={0.25} y={1.9} />
      <DirtBase r={0.9} />
    </group>
  );
}

// ── Scrap machinery: old generator or pump ───────────────────────────
function ScrapMachinery({ rot = 0 }) {
  const body = useMat("metal", { color: "#5a4a38" });
  const rust = useMat("metal", { color: "#7a4a28" });
  const pipe = useMat("metal", { color: "#4a4438" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 1, 0.8]} />
        <meshStandardMaterial {...body} />
      </mesh>
      {/* Rust patch */}
      <mesh position={[0, 0.5, 0.41]} castShadow>
        <boxGeometry args={[0.6, 0.4, 0.02]} />
        <meshStandardMaterial {...rust} />
      </mesh>
      {/* Generator head */}
      <mesh position={[0, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.6, 8]} />
        <meshStandardMaterial {...body} />
      </mesh>
      {/* Exhaust pipe */}
      <mesh position={[0.2, 1.8, 0]} rotation-z={0.3} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.6, 5]} />
        <meshStandardMaterial {...pipe} />
      </mesh>
      <mesh position={[0.42, 1.95, 0]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.3, 5]} />
        <meshStandardMaterial {...pipe} />
      </mesh>
      {/* Base feet */}
      {[-0.5, 0.5].map((x, i) => (
        <mesh key={i} position={[x, 0.05, 0]} castShadow>
          <boxGeometry args={[0.15, 0.1, 0.8]} />
          <meshStandardMaterial {...rust} />
        </mesh>
      ))}
      <DirtBase r={1} />
    </group>
  );
}

// ── Faded sign: painted board on a post ──────────────────────────────
function FadedSign({ text, rot = 0, bgColor }) {
  const wood = useMat("wood", { color: "#5a4a36" });
  const tex = useMemo(() => makeSignTexture(text, bgColor), [text, bgColor]);
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 1, 0]} castShadow>
        <boxGeometry args={[0.08, 2, 0.08]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.5, 0.06]} />
        <meshStandardMaterial map={tex} color="#ffffff" roughness={0.9} />
      </mesh>
    </group>
  );
}

// ── Scattered debris: small metal and wood scrap ─────────────────────
function ScatteredDebris({ rot = 0, variant = 0 }) {
  const metal = useMat("metal", { color: "#4a4038" });
  const metal2 = useMat("metal", { color: "#6a5040" });
  const wood = useMat("wood", { color: "#5a4a36" });
  return (
    <group rotation-y={rot}>
      {variant === 0 && (
        <>
          <mesh position={[0, 0.08, 0]} rotation={[0.3, 0, 0.4]} castShadow receiveShadow>
            <boxGeometry args={[0.4, 0.04, 0.3]} />
            <meshStandardMaterial {...metal} />
          </mesh>
          <mesh position={[0.2, 0.06, 0.15]} rotation={[0.1, 0.8, 0.2]} castShadow>
            <boxGeometry args={[0.25, 0.03, 0.15]} />
            <meshStandardMaterial {...metal2} />
          </mesh>
        </>
      )}
      {variant === 1 && (
        <>
          <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.3, 6]} />
            <meshStandardMaterial {...metal} />
          </mesh>
          <mesh position={[0.25, 0.08, 0.1]} rotation={[0.2, 0.5, 0.3]} castShadow>
            <boxGeometry args={[0.2, 0.04, 0.15]} />
            <meshStandardMaterial {...wood} />
          </mesh>
        </>
      )}
      {variant === 2 && (
        <>
          <mesh position={[0, 0.1, 0]} rotation-z={0.4} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.5, 5]} />
            <meshStandardMaterial {...metal} />
          </mesh>
          <mesh position={[0.15, 0.05, 0.1]} rotation={[0.3, 0.6, 0.1]} castShadow>
            <boxGeometry args={[0.2, 0.03, 0.12]} />
            <meshStandardMaterial {...metal2} />
          </mesh>
        </>
      )}
      <DirtBase r={0.6} color="#2e2620" />
    </group>
  );
}

// ── Main dressing: positions all elements around existing Dry Gulch ──
// Existing elements (DO NOT MOVE — reference points only):
//   Company row:  shack (-14, 6) and (-14, -4)
//   Storage shed:  shack (4, -12)
//   Cactus Bar:   shack (14, 6)         Quartermaster: shack (16, -4)
//   Wire relay:   antenna (-20, -10)   Campfire:      (0, 2)
//   Town board:   (-3, 3)               Exit sign:     (0, 25)
//   Wreck:        (2, 20)
//
// Dressing fills gaps between buildings, lining the main street from the
// south entrance to the town square. No new colliders — visual only.
export default function DryGulchDressing() {
  return (
    <group>
      {/* ── Covered porches near main buildings ── */}
      <group position={[12, 0, 9]} rotation-y={-0.3}><CoveredPorch variant={0} /></group>
      <group position={[15, 0, -1]} rotation-y={0.4}><CoveredPorch variant={1} rot={0.3} /></group>
      <group position={[-13, 0, 9]} rotation-y={0.15}><CoveredPorch variant={1} /></group>

      {/* ── Water tower: tall settlement anchor marking the Cactus Bar/Company
           commercial center — a large recognizable silhouette visible from the
           south approach, giving the town a clear landmark core ── */}
      <group position={[20, 0, 2]} rotation-y={0.2}><WaterTower /></group>

      {/* ── Small residences ── */}
      <group position={[-10, 0, 1]} rotation-y={0.2}><SmallResidence /></group>
      <group position={[-4, 0, 17]} rotation-y={-0.3}><SmallResidence variant={1} rot={0.5} /></group>
      <group position={[20, 0, 10]} rotation-y={0.5}><SmallResidence variant={2} rot={-1.5} /></group>

      {/* ── Utility poles along the main street ── */}
      <group position={[-6, 0, 10]}><UtilityPole /></group>
      <group position={[-6, 0, 2]}><UtilityPole /></group>
      <group position={[-6, 0, -6]}><UtilityPole /></group>
      <group position={[8, 0, 10]}><UtilityPole /></group>
      <group position={[8, 0, 2]}><UtilityPole /></group>
      <group position={[8, 0, -6]}><UtilityPole /></group>

      {/* ── Overhead cables between poles ── */}
      <OverheadCable from={[-6, 10]} to={[-6, 2]} />
      <OverheadCable from={[-6, 2]} to={[-6, -6]} />
      <OverheadCable from={[8, 10]} to={[8, 2]} />
      <OverheadCable from={[8, 2]} to={[8, -6]} />
      <OverheadCable from={[-6, 2]} to={[8, 2]} />

      {/* ── Trading tables ── */}
      <group position={[12, 0, 1]} rotation-y={0}><TradingTable /></group>
      <group position={[11, 0, 9]} rotation-y={-0.3}><TradingTable rot={0.5} /></group>

      {/* ── Supply stacks ── */}
      <group position={[14, 0, 1]} rotation-y={0.2}><SupplyStack /></group>
      <group position={[1, 0, -9]} rotation-y={0.1}><SupplyStack rot={0.6} /></group>

      {/* ── Scrap machinery ── */}
      <group position={[-18, 0, -14]} rotation-y={0.5}><ScrapMachinery /></group>
      <group position={[7, 0, -16]} rotation-y={-0.3}><ScrapMachinery rot={1.2} /></group>

      {/* ── Faded painted signs ── */}
      <group position={[13, 0, 10.5]} rotation-y={-0.3}><FadedSign text="CACTUS" /></group>
      <group position={[15, 0, 1.5]} rotation-y={0.4}><FadedSign text="SUPPLIES" /></group>
      <group position={[-3, 0, 22]} rotation-y={0.2}><FadedSign text="DRY GULCH" bgColor="#5a4a30" /></group>

      {/* ── Scattered debris ── */}
      <group position={[-8, 0, 12]} rotation-y={0.4}><ScatteredDebris /></group>
      <group position={[6, 0, 14]} rotation-y={-0.6}><ScatteredDebris variant={1} rot={1.5} /></group>
      <group position={[-10, 0, -8]} rotation-y={0.8}><ScatteredDebris variant={2} rot={-0.5} /></group>
      <group position={[12, 0, -10]} rotation-y={0.2}><ScatteredDebris variant={0} rot={2.1} /></group>
      <group position={[18, 0, 8]} rotation-y={-0.4}><ScatteredDebris variant={1} rot={0.8} /></group>
    </group>
  );
}