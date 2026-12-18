// Environmental dressing for the Wastes (overworld) — a post-apocalyptic travel
// corridor, not a settlement. Dresses the existing overworld with broken asphalt,
// faded road markings, damaged highway signs, abandoned/overturned vehicles,
// concrete barriers, utility poles with broken cables, small rock formations,
// dry scrub, roadside debris, old crates, and two partially collapsed roadside
// structures. A clear visual route connects Reservoir (west), the Quiet Stretch
// spur (north), and Dry Gulch (east).
//
// All existing entrances, zone transitions, checkpoints, colliders, props,
// interactables, quests, flags, combat, and gameplay in world.js remain
// untouched. This is visual-only — no new colliders. Low-poly, mobile-friendly,
// using the shared procedural weathered material system (materials.js).
import * as THREE from "three";
import { useMemo } from "react";
import { useMat } from "@/game/materials";
import { DirtBase } from "./DetailKit";
import { Wreck } from "./Rigs";

// ── Faded dashed center-line texture for the road ─────────────────────
function makeDashTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 64;
  const x = c.getContext("2d");
  x.clearRect(0, 0, 256, 64);
  // faded yellow center dashes (run along U / road length)
  for (let i = 0; i < 4; i++) {
    const dx = i * 64;
    x.fillStyle = "rgba(176,148,58,0.42)";
    x.fillRect(dx + 6, 27, 42, 7);
    x.fillStyle = "rgba(120,100,40,0.25)";
    x.fillRect(dx + 6, 34, 42, 3);
  }
  // weathering flecks
  for (let i = 0; i < 26; i++) {
    x.fillStyle = `rgba(40,35,25,${0.08 + Math.random() * 0.12})`;
    x.beginPath(); x.arc(Math.random() * 256, Math.random() * 64, 1 + Math.random() * 2, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Faded painted highway-sign texture ────────────────────────────────
function makeHighwaySignTexture(lines, bgColor) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = bgColor || "#5e6062";
  x.fillRect(0, 0, 256, 128);
  // oxidized streaks
  for (let i = 0; i < 5; i++) {
    const gx = Math.random() * 256;
    const g = x.createLinearGradient(gx, 0, gx, 128);
    g.addColorStop(0, "rgba(120,80,40,0.18)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(gx, 0, 5 + Math.random() * 6, 128);
  }
  // rust patches
  for (let i = 0; i < 10; i++) {
    const xx = Math.random() * 256, yy = Math.random() * 128, r = 6 + Math.random() * 14;
    const g = x.createRadialGradient(xx, yy, 0, xx, yy, r);
    g.addColorStop(0, "rgba(120,60,30,0.3)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  }
  // faded painted text lines
  x.font = "bold 34px monospace";
  x.textAlign = "center";
  x.textBaseline = "middle";
  const lh = 128 / (lines.length + 1);
  lines.forEach((ln, i) => {
    const y = lh * (i + 1);
    x.fillStyle = "rgba(30,28,24,0.4)";
    x.fillText(ln, 128, y + 2);
    x.fillStyle = "rgba(225,220,205,0.4)";
    x.fillText(ln, 128, y);
  });
  // paint flakes
  for (let i = 0; i < 30; i++) {
    x.fillStyle = `rgba(40,38,34,${0.1 + Math.random() * 0.12})`;
    x.beginPath(); x.arc(Math.random() * 256, Math.random() * 128, 1 + Math.random() * 2.5, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Broken asphalt road segment (flat, cracked, weathered) ───────────
function RoadSegment({ len, w = 6 }) {
  const mat = useMat("asphalt", { color: "#4a4844", repeat: 2 });
  return (
    <mesh position={[0, 0.03, 0]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[len, w]} />
      <meshStandardMaterial {...mat} />
    </mesh>
  );
}

// ── Faded dashed center line over a road stretch ─────────────────────
function CenterLine({ len, w = 0.28 }) {
  const tex = useMemo(() => {
    const t = makeDashTexture();
    t.repeat.set(Math.max(1, Math.round(len / 8)), 1);
    return t;
  }, [len]);
  return (
    <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[len, w]} />
      <meshStandardMaterial map={tex} color="#c8b870" transparent opacity={0.55} roughness={0.95} />
    </mesh>
  );
}

// ── Faded solid edge line ────────────────────────────────────────────
function EdgeLine({ len, z }) {
  return (
    <mesh position={[0, 0.045, z]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[len, 0.14]} />
      <meshStandardMaterial color="#9a9080" transparent opacity={0.3} roughness={0.95} />
    </mesh>
  );
}

// ── A full road stretch: asphalt + center dashes + edge lines ─────────
function RoadStretch({ cx, cz, len, w = 6, rot = 0 }) {
  return (
    <group position={[cx, 0, cz]} rotation-y={rot}>
      <RoadSegment len={len} w={w} />
      <CenterLine len={len} />
      <EdgeLine len={len} z={w / 2 - 0.25} />
      <EdgeLine len={len} z={-(w / 2 - 0.25)} />
    </group>
  );
}

// ── Highway gantry sign: overhead panel on two posts ─────────────────
function HighwaySign({ lines, rot = 0, bgColor }) {
  const post = useMat("metal", { color: "#5a5550" });
  const tex = useMemo(() => makeHighwaySignTexture(lines, bgColor), [lines, bgColor]);
  return (
    <group rotation-y={rot}>
      {[-2.8, 2.8].map((x, i) => (
        <mesh key={i} position={[x, 3, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.13, 6, 6]} />
          <meshStandardMaterial {...post} />
        </mesh>
      ))}
      <mesh position={[0, 5.7, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.5, 1.9, 0.12]} />
        <meshStandardMaterial map={tex} color="#ffffff" roughness={0.85} metalness={0.1} />
      </mesh>
      <mesh position={[0, 4.9, 0.1]} castShadow>
        <boxGeometry args={[7.2, 0.1, 0.1]} />
        <meshStandardMaterial {...post} />
      </mesh>
    </group>
  );
}

// ── Overturned vehicle: wreck body tilted on its side ────────────────
function OverturnedCar({ rot = 0 }) {
  const body = useMat("metal", { color: "#6a4a32" });
  const cabin = useMat("metal", { color: "#4a2a20" });
  const wheel = useMat("metal", { color: "#2a2a2a" });
  return (
    <group rotation-y={rot} rotation-z={1.45}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[3, 0.8, 1.5]} />
        <meshStandardMaterial {...body} />
      </mesh>
      <mesh position={[-0.2, 1.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.6, 1.3]} />
        <meshStandardMaterial {...cabin} />
      </mesh>
      <mesh position={[1.5, 0.35, 0]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.35, 0.35, 0.3, 8]} />
        <meshStandardMaterial {...wheel} />
      </mesh>
      <mesh position={[-1.5, 0.35, 0]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.35, 0.35, 0.3, 8]} />
        <meshStandardMaterial {...wheel} />
      </mesh>
    </group>
  );
}

// ── Jersey barrier: low trapezoid concrete block ─────────────────────
function JerseyBarrier({ rot = 0 }) {
  const mat = useMat("concrete", { color: "#7a7670" });
  const stain = useMat("concrete", { color: "#5a5650" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.9, 0.5]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[0, 0.95, 0.12]} castShadow>
        <boxGeometry args={[1.8, 0.18, 0.28]} />
        <meshStandardMaterial {...stain} />
      </mesh>
      <DirtBase r={1.1} />
    </group>
  );
}

// ── Utility pole with optional lean and a broken hanging cable ───────
function WastesPole({ lean = 0, broken = false }) {
  const pole = useMat("wood", { color: "#4a3a24" });
  const crossbar = useMat("wood", { color: "#3a2a1a" });
  const insulator = useMat("plastic", { color: "#5a4a3a" });
  const cable = useMat("metal", { color: "#2a2520", roughness: 0.8, metalness: 0.1 });
  return (
    <group rotation-z={lean}>
      <mesh position={[0, 3, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 6, 6]} />
        <meshStandardMaterial {...pole} />
      </mesh>
      {!broken && (
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[1.4, 0.08, 0.08]} />
          <meshStandardMaterial {...crossbar} />
        </mesh>
      )}
      {!broken && [-0.6, 0, 0.6].map((x, i) => (
        <mesh key={i} position={[x, 5.35, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.15, 5]} />
          <meshStandardMaterial {...insulator} />
        </mesh>
      ))}
      {broken && (
        <mesh position={[0.3, 3.4, 0]} rotation-z={0.2} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 2.4, 4]} />
          <meshStandardMaterial {...cable} />
        </mesh>
      )}
    </group>
  );
}

// ── Dead scrub: dry leafless twigs ────────────────────────────────────
function DeadScrub({ rot = 0 }) {
  const mat = useMat("wood", { color: "#5a4a32" });
  return (
    <group rotation-y={rot}>
      <DirtBase r={0.6} color="#4a3a24" />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.12, 0.35, Math.sin(a) * 0.12]} rotation={[0.4, a, 0.3]} castShadow>
            <cylinderGeometry args={[0.03, 0.05, 0.7, 4]} />
            <meshStandardMaterial {...mat} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.55, 0]} rotation={[0.2, 0, 0.4]} castShadow>
        <cylinderGeometry args={[0.03, 0.04, 0.5, 4]} />
        <meshStandardMaterial {...mat} />
      </mesh>
    </group>
  );
}

// ── Small rock formation: a couple of clustered boulders ──────────────
function RockCluster({ rot = 0 }) {
  const mat = useMat("rock", { color: "#8a7e68", flatShading: true });
  const mat2 = useMat("rock", { color: "#6e6450", flatShading: true });
  return (
    <group rotation-y={rot}>
      <DirtBase r={1.5} color="#5a4a38" />
      <mesh position={[0, 0.5, 0]} rotation={[0.4, 0.8, 0.2]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.9]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[0.9, 0.3, 0.5]} rotation={[0.2, 1.4, 0.6]} scale={0.6} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.9]} />
        <meshStandardMaterial {...mat2} />
      </mesh>
      <mesh position={[-0.7, 0.2, 0.6]} rotation={[-0.3, 0.5, 0.4]} scale={0.45} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.9]} />
        <meshStandardMaterial {...mat2} />
      </mesh>
    </group>
  );
}

// ── Roadside debris: small metal/wood scrap (visual only) ────────────
function RoadDebris({ rot = 0, variant = 0 }) {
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
          <mesh position={[0, 0.1, 0]} rotation-z={0.4} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.5, 5]} />
            <meshStandardMaterial {...metal} />
          </mesh>
          <mesh position={[0.18, 0.06, 0.1]} rotation={[0.3, 0.6, 0.1]} castShadow>
            <boxGeometry args={[0.2, 0.03, 0.12]} />
            <meshStandardMaterial {...wood} />
          </mesh>
        </>
      )}
      {variant === 2 && (
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.25, 6]} />
          <meshStandardMaterial {...metal2} />
        </mesh>
      )}
      <DirtBase r={0.6} color="#2e2620" />
    </group>
  );
}

// ── Old crate (reuses the weathered wood look) ────────────────────────
function OldCrate({ rot = 0 }) {
  const mat = useMat("wood", { color: "#8a6a3a" });
  const edge = useMat("wood", { color: "#5a4220" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.84, 0.06, 0.84]} />
        <meshStandardMaterial {...edge} />
      </mesh>
      <DirtBase r={0.7} />
    </group>
  );
}

// ── Partially collapsed roadside structure: a ruined concrete shell ─
function CollapsedStructure({ rot = 0 }) {
  const wall = useMat("concrete", { color: "#8a8278" });
  const wall2 = useMat("concrete", { color: "#787068" });
  const slab = useMat("concrete", { color: "#6a6258" });
  const rebar = useMat("metal", { color: "#5a4530" });
  return (
    <group rotation-y={rot}>
      {/* back wall still standing */}
      <mesh position={[0, 1.2, -1.6]} castShadow receiveShadow>
        <boxGeometry args={[4, 2.4, 0.3]} />
        <meshStandardMaterial {...wall} />
      </mesh>
      {/* rebar from the broken top of the back wall */}
      {[-1.4, -0.4, 0.6, 1.4].map((x, i) => (
        <mesh key={i} position={[x, 2.55, -1.6]} rotation={[0, 0, (i - 1.5) * 0.1]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.4, 4]} />
          <meshStandardMaterial {...rebar} />
        </mesh>
      ))}
      {/* side wall stub (left, low) */}
      <mesh position={[-1.9, 0.7, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 1.4, 3.2]} />
        <meshStandardMaterial {...wall2} />
      </mesh>
      {/* collapsed roof slab on the ground, tilted */}
      <mesh position={[0.3, 0.35, 0.4]} rotation={[0.08, 0.2, 0.18]} castShadow receiveShadow>
        <boxGeometry args={[4, 0.3, 3.2]} />
        <meshStandardMaterial {...slab} />
      </mesh>
      {/* rubble chunks */}
      <mesh position={[1.6, 0.2, 1.2]} rotation={[0.3, 0.6, 0.2]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.4]} />
        <meshStandardMaterial {...wall2} />
      </mesh>
      <mesh position={[-1.2, 0.15, 1.6]} rotation={[-0.2, 0.4, 0.3]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.3]} />
        <meshStandardMaterial {...slab} />
      </mesh>
      <DirtBase r={3} color="#3a3328" />
    </group>
  );
}

// ── Main dressing: positions all elements along the Wastes corridor ─
// The corridor runs along the x-axis (z≈0) from Reservoir (west, x=-78) to
// Dry Gulch (east, x=78), with a north spur to the Quiet Stretch (x=0,z=-40).
// Existing overworld props/colliders/flags/entrances (world.js) are avoided;
// dressing is visual-only and adds no colliders.
export default function WastesDressing() {
  return (
    <group>
      {/* ── Broken asphalt road: main corridor (z≈0) ── */}
      <RoadStretch cx={-72} cz={0} len={10} />
      <RoadStretch cx={-60} cz={0} len={12} />
      <RoadStretch cx={-46} cz={0} len={12} />
      <RoadStretch cx={-32} cz={0} len={12} />
      <RoadStretch cx={-18} cz={0} len={12} />
      <RoadStretch cx={-6} cz={0} len={12} />
      <RoadStretch cx={8} cz={0} len={12} />
      <RoadStretch cx={22} cz={0} len={12} />
      <RoadStretch cx={36} cz={0} len={12} />
      <RoadStretch cx={50} cz={0} len={12} />
      <RoadStretch cx={64} cz={0} len={12} />
      <RoadStretch cx={74} cz={0} len={8} />

      {/* ── North spur to the Quiet Stretch (x≈0, z 0→-40) ── */}
      <group rotation-y={Math.PI / 2}>
        <RoadStretch cx={-8} cz={0} len={10} w={5} />
        <RoadStretch cx={-20} cz={0} len={12} w={5} />
        <RoadStretch cx={-33} cz={0} len={12} w={5} />
      </group>

      {/* ── Highway gantry signs marking the route ── */}
      <group position={[-50, 0, 0]}><HighwaySign lines={["RESERVOIR", "< WEST"]} rot={0} /></group>
      <group position={[0, 0, 6]}><HighwaySign lines={["QUIET STRETCH", "^ NORTH", "DRY GULCH >", "EAST"]} rot={0} bgColor="#5a5a5c" /></group>
      <group position={[50, 0, 0]}><HighwaySign lines={["DRY GULCH", "EAST >"]} rot={0} /></group>

      {/* ── Abandoned / overturned vehicles on the road ── */}
      <group position={[-56, 0, 1.5]} rotation-y={0.2}><Wreck /></group>
      <group position={[-24, 0, -1.8]} rotation-y={1.6}><OverturnedCar /></group>
      <group position={[16, 0, 1.6]} rotation-y={-0.3}><Wreck /></group>
      <group position={[44, 0, -1.6]} rotation-y={0.4}><OverturnedCar rot={0.5} /></group>
      <group position={[68, 0, 1.4]} rotation-y={0.1}><Wreck /></group>

      {/* ── Concrete jersey barriers along the shoulders ── */}
      <group position={[-68, 0, 3]}><JerseyBarrier /></group>
      <group position={[-58, 0, -3]} rotation-y={0.1}><JerseyBarrier rot={0.2} /></group>
      <group position={[-44, 0, 3]}><JerseyBarrier rot={-0.1} /></group>
      <group position={[-28, 0, -3]}><JerseyBarrier /></group>
      <group position={[-14, 0, 3]} rotation-y={0.05}><JerseyBarrier rot={0.15} /></group>
      <group position={[6, 0, -3]}><JerseyBarrier /></group>
      <group position={[24, 0, 3]}><JerseyBarrier rot={-0.1} /></group>
      <group position={[38, 0, -3]}><JerseyBarrier rot={0.1} /></group>
      <group position={[54, 0, 3]}><JerseyBarrier /></group>
      <group position={[70, 0, -3]} rotation-y={0.05}><JerseyBarrier rot={0.2} /></group>

      {/* ── Utility poles along the corridor (some leaning / broken) ── */}
      <group position={[-70, 0, 4]}><WastesPole /></group>
      <group position={[-58, 0, -4]}><WastesPole lean={0.12} /></group>
      <group position={[-46, 0, 4]}><WastesPole broken /></group>
      <group position={[-34, 0, -4]}><WastesPole lean={-0.08} /></group>
      <group position={[-22, 0, 4]}><WastesPole /></group>
      <group position={[-10, 0, -4]}><WastesPole broken /></group>
      <group position={[2, 0, 4]}><WastesPole lean={0.1} /></group>
      <group position={[14, 0, -4]}><WastesPole /></group>
      <group position={[26, 0, 4]}><WastesPole lean={-0.14} /></group>
      <group position={[38, 0, -4]}><WastesPole /></group>
      <group position={[50, 0, 4]}><WastesPole broken /></group>
      <group position={[62, 0, -4]}><WastesPole lean={0.08} /></group>
      <group position={[74, 0, 4]}><WastesPole /></group>
      {/* spur poles */}
      <group position={[4, 0, -10]}><WastesPole /></group>
      <group position={[4, 0, -22]}><WastesPole lean={0.1} /></group>
      <group position={[4, 0, -34]}><WastesPole broken /></group>

      {/* ── Small rock formations off the road ── */}
      <group position={[-72, 0, -8]} rotation-y={0.3}><RockCluster /></group>
      <group position={[-42, 0, 12]} rotation-y={1.2}><RockCluster rot={0.5} /></group>
      <group position={[8, 0, -12]} rotation-y={0.6}><RockCluster rot={-0.4} /></group>
      <group position={[28, 0, 9]} rotation-y={2.1}><RockCluster rot={0.8} /></group>
      <group position={[48, 0, -12]} rotation-y={0.4}><RockCluster /></group>
      <group position={[72, 0, 9]} rotation-y={1.5}><RockCluster rot={0.3} /></group>

      {/* ── Dry scrub / dead vegetation along the roadside ── */}
      <group position={[-66, 0, 6]}><DeadScrub /></group>
      <group position={[-54, 0, -7]} rotation-y={0.8}><DeadScrub rot={1.2} /></group>
      <group position={[-40, 0, 7]} rotation-y={1.5}><DeadScrub rot={0.4} /></group>
      <group position={[-30, 0, -7]}><DeadScrub rot={2.1} /></group>
      <group position={[-18, 0, 6]} rotation-y={0.3}><DeadScrub /></group>
      <group position={[-4, 0, -7]}><DeadScrub rot={0.9} /></group>
      <group position={[10, 0, 6]} rotation-y={1.1}><DeadScrub rot={-0.5} /></group>
      <group position={[20, 0, -7]}><DeadScrub rot={1.6} /></group>
      <group position={[32, 0, 6]} rotation-y={0.5}><DeadScrub /></group>
      <group position={[46, 0, -7]} rotation-y={2.0}><DeadScrub rot={0.7} /></group>
      <group position={[58, 0, 6]}><DeadScrub rot={-0.3} /></group>
      <group position={[70, 0, -7]} rotation-y={0.9}><DeadScrub rot={1.3} /></group>
      <group position={[-6, 0, -16]}><DeadScrub rot={0.6} /></group>
      <group position={[-6, 0, -28]} rotation-y={1.2}><DeadScrub rot={-0.8} /></group>

      {/* ── Roadside debris ── */}
      <group position={[-62, 0, 5]} rotation-y={0.4}><RoadDebris /></group>
      <group position={[-48, 0, -6]} rotation-y={-0.6}><RoadDebris variant={1} rot={1.5} /></group>
      <group position={[-36, 0, 5]} rotation-y={0.8}><RoadDebris variant={2} rot={-0.5} /></group>
      <group position={[-20, 0, -6]} rotation-y={0.2}><RoadDebris /></group>
      <group position={[4, 0, 5]} rotation-y={-0.4}><RoadDebris variant={1} rot={2.1} /></group>
      <group position={[18, 0, -6]} rotation-y={0.6}><RoadDebris variant={2} /></group>
      <group position={[34, 0, 5]} rotation-y={0.3}><RoadDebris rot={0.8} /></group>
      <group position={[56, 0, -6]} rotation-y={-0.5}><RoadDebris variant={1} /></group>
      <group position={[66, 0, 5]} rotation-y={0.9}><RoadDebris variant={2} rot={1.2} /></group>
      <group position={[0, 0, -18]} rotation-y={0.4}><RoadDebris /></group>

      {/* ── Old crates ── */}
      <group position={[-52, 0, 5]} rotation-y={0.3}><OldCrate /></group>
      <group position={[12, 0, -6]} rotation-y={0.7}><OldCrate rot={0.5} /></group>
      <group position={[44, 0, 6]} rotation-y={-0.4}><OldCrate rot={1.1} /></group>
      <group position={[64, 0, -5]} rotation-y={0.5}><OldCrate rot={0.3} /></group>

      {/* ── Two partially collapsed roadside structures ── */}
      <group position={[-48, 0, 9]} rotation-y={-0.3}><CollapsedStructure rot={0.2} /></group>
      <group position={[60, 0, -9]} rotation-y={0.4}><CollapsedStructure rot={-0.2} /></group>
    </group>
  );
}