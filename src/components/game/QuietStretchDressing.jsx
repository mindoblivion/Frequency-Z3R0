// Environmental dressing for the Quiet Stretch — the game's first major
// environmental danger zone: an irradiated runoff ravine. Dresses the existing
// ravine with a gradual west→east danger transition:
//   WEST (entrance):  dry rocky terrain, weathered hazard warning markers
//   MID:              darker soil, dead vegetation, abandoned survey/research
//                     equipment, damaged utility hardware, mineral staining
//   CENTER (mutant):  mutated vegetation, faint radiation discoloration — kept
//                     clear around the mutant spawn for combat sightlines
//   EAST (deep):      heaviest mutation, deteriorating infrastructure, drainage
//                     outflows, scattered debris, leading to the east exit
//
// Palette is restrained: sickly yellow/olive, dirty turquoise, faint radioactive
// green — no bright neon. Reuses the shared procedural weathered materials
// (materials.js). All existing interactables, colliders, props, the mutant
// spawn, the flag, quests, combat, and zone transitions in world.js remain
// untouched. Visual-only — no new colliders. Low-poly, mobile-friendly.
import * as THREE from "three";
import { useMemo } from "react";
import { useMat } from "@/game/materials";
import { DirtBase } from "./DetailKit";

// ── Faded radiation-trefoil warning sign texture ──────────────────────
// A weathered yellow warning board with the classic three-blade trefoil.
// Faded and stained so it reads as decades-old, not freshly painted.
function makeTrefoilTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  // faded sickly yellow background
  x.fillStyle = "#7a6a28";
  x.fillRect(0, 0, 128, 128);
  // oxidized streaks
  for (let i = 0; i < 4; i++) {
    const gx = Math.random() * 128;
    const g = x.createLinearGradient(gx, 0, gx, 128);
    g.addColorStop(0, "rgba(90,60,30,0.2)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(gx, 0, 4 + Math.random() * 5, 128);
  }
  // the trefoil: central circle + three blades 120° apart
  x.fillStyle = "rgba(28,26,22,0.78)";
  x.beginPath(); x.arc(64, 64, 12, 0, Math.PI * 2); x.fill();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
    x.beginPath();
    x.moveTo(64, 64);
    x.arc(64, 64, 34, a - 0.5, a + 0.5);
    x.closePath();
    x.fill();
  }
  // weathering flecks and flakes
  for (let i = 0; i < 26; i++) {
    x.fillStyle = `rgba(40,36,28,${0.1 + Math.random() * 0.14})`;
    x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2.5, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Faded yellow-black hazard stripe texture (for posts) ───────────────
function makeHazardTexture() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#2a2620"; x.fillRect(0, 0, 64, 128);
  x.fillStyle = "#7a6a28";
  for (let i = 0; i < 6; i++) {
    const y = i * 22;
    x.beginPath(); x.moveTo(0, y); x.lineTo(64, y - 16); x.lineTo(64, y + 6); x.lineTo(0, y + 22); x.closePath(); x.fill();
  }
  for (let i = 0; i < 18; i++) {
    x.fillStyle = `rgba(40,36,28,${0.1 + Math.random() * 0.14})`;
    x.beginPath(); x.arc(Math.random() * 64, Math.random() * 128, 1 + Math.random() * 2, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Hazard warning post: faded yellow-black striped post ──────────────
function HazardPost({ rot = 0 }) {
  const tex = useMemo(() => makeHazardTexture(), []);
  const cap = useMat("metal", { color: "#4a4438" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 1.2, 6]} />
        <meshStandardMaterial map={tex} color="#ffffff" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow>
        <boxGeometry args={[0.16, 0.08, 0.16]} />
        <meshStandardMaterial {...cap} />
      </mesh>
      <DirtBase r={0.5} color="#3a3424" />
    </group>
  );
}

// ── Staked trefoil warning sign ───────────────────────────────────────
function TrefoilSign({ rot = 0 }) {
  const tex = useMemo(() => makeTrefoilTexture(), []);
  const stake = useMat("wood", { color: "#4a3a24" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 1.4, 5]} />
        <meshStandardMaterial {...stake} />
      </mesh>
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.5, 0.04]} />
        <meshStandardMaterial map={tex} color="#ffffff" roughness={0.9} />
      </mesh>
      <DirtBase r={0.5} color="#3a3424" />
    </group>
  );
}

// ── Survey tripod: a tipped/leaning scientific tripod ──────────────────
function SurveyTripod({ rot = 0, tipped = false }) {
  const leg = useMat("metal", { color: "#5a5650", roughness: 0.6, metalness: 0.2 });
  const head = useMat("metal", { color: "#3a3830" });
  return (
    <group rotation-y={rot} rotation-z={tipped ? 0.5 : 0}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        const lx = Math.cos(a) * 0.35, lz = Math.sin(a) * 0.35;
        return (
          <mesh key={i} position={[lx * 0.5, 0.5, lz * 0.5]} rotation={[lz * 0.9, 0, -lx * 0.9]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 1.1, 5]} />
            <meshStandardMaterial {...leg} />
          </mesh>
        );
      })}
      <mesh position={[0, 1.0, 0]} castShadow>
        <boxGeometry args={[0.1, 0.1, 0.1]} />
        <meshStandardMaterial {...head} />
      </mesh>
      {/* sight scope */}
      <mesh position={[0, 1.12, 0]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.18, 6]} />
        <meshStandardMaterial {...head} />
      </mesh>
      <DirtBase r={0.6} color="#2e2a20" />
    </group>
  );
}

// ── Sample case: a metal field case with sample tubes ──────────────────
function SampleCase({ rot = 0 }) {
  const box = useMat("metal", { color: "#4a504c", roughness: 0.7, metalness: 0.15 });
  const tube = useMat("plastic", { color: "#5a6a4a" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.36, 0.45]} />
        <meshStandardMaterial {...box} />
      </mesh>
      {/* open lid, propped ajar */}
      <mesh position={[0, 0.4, -0.18]} rotation-x={-0.7} castShadow>
        <boxGeometry args={[0.7, 0.04, 0.4]} />
        <meshStandardMaterial {...box} />
      </mesh>
      {/* exposed sample tubes */}
      {[-0.2, 0, 0.2].map((x, i) => (
        <mesh key={i} position={[x, 0.24, 0.05]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.22, 6]} />
          <meshStandardMaterial {...tube} />
        </mesh>
      ))}
      <DirtBase r={0.6} color="#2e2a20" />
    </group>
  );
}

// ── Survey marker stake with faded ribbon ─────────────────────────────
function SurveyStake({ rot = 0 }) {
  const stake = useMat("wood", { color: "#5a4a36" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.05, 0.7, 0.05]} />
        <meshStandardMaterial {...stake} />
      </mesh>
      {/* faded ribbon rag tied near top */}
      <mesh position={[0, 0.6, 0.04]} rotation-x={0.2} castShadow>
        <boxGeometry args={[0.12, 0.04, 0.02]} />
        <meshStandardMaterial color="#7a6a3a" roughness={0.95} />
      </mesh>
      <DirtBase r={0.4} color="#3a3424" />
    </group>
  );
}

// ── Damaged utility junction box: cabinet, door ajar ───────────────────
function JunctionBox({ rot = 0 }) {
  const cab = useMat("metal", { color: "#4a5450", roughness: 0.7, metalness: 0.2 });
  const door = useMat("metal", { color: "#3a4440" });
  const wire = useMat("metal", { color: "#2a2520", roughness: 0.8, metalness: 0.1 });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 1.4, 0.4]} />
        <meshStandardMaterial {...cab} />
      </mesh>
      {/* door ajar, hanging open */}
      <mesh position={[0.42, 0.7, 0]} rotation-y={1.0} castShadow>
        <boxGeometry args={[0.04, 1.3, 0.36]} />
        <meshStandardMaterial {...door} />
      </mesh>
      {/* dangling wire */}
      <mesh position={[0.2, 0.5, 0.15]} rotation-z={0.4} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.5, 4]} />
        <meshStandardMaterial {...wire} />
      </mesh>
      <DirtBase r={0.7} color="#2e2a20" />
    </group>
  );
}

// ── Leaning / broken utility pole (ravine variant) ─────────────────────
function RavinePole({ lean = 0, broken = false }) {
  const pole = useMat("wood", { color: "#3e3020" });
  const crossbar = useMat("wood", { color: "#2e2218" });
  const cable = useMat("metal", { color: "#1e1a16", roughness: 0.8, metalness: 0.1 });
  return (
    <group rotation-z={lean}>
      <mesh position={[0, 2.2, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 4.4, 6]} />
        <meshStandardMaterial {...pole} />
      </mesh>
      {!broken && (
        <mesh position={[0, 3.9, 0]} castShadow>
          <boxGeometry args={[1.1, 0.07, 0.07]} />
          <meshStandardMaterial {...crossbar} />
        </mesh>
      )}
      {broken && (
        <mesh position={[0.25, 2.5, 0]} rotation-z={0.25} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 1.8, 4]} />
          <meshStandardMaterial {...cable} />
        </mesh>
      )}
    </group>
  );
}

// ── Mutated scrub: a twisted sickly plant with faint green tint ─────────
function MutantScrub({ rot = 0 }) {
  const mat = useMat("wood", { color: "#4a5a2e", roughness: 0.95 });
  const bulb = useMat("plastic", { color: "#5a7a3e", roughness: 0.9 });
  return (
    <group rotation-y={rot}>
      <DirtBase r={0.6} color="#3a3a24" />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.14, 0.4, Math.sin(a) * 0.14]} rotation={[0.5, a, 0.4]} castShadow>
            <cylinderGeometry args={[0.03, 0.05, 0.8, 4]} />
            <meshStandardMaterial {...mat} />
          </mesh>
        );
      })}
      {/* sickly bulbous growth on top — faint rad-green, not neon */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <dodecahedronGeometry args={[0.13]} />
        <meshStandardMaterial {...bulb} flatShading />
      </mesh>
    </group>
  );
}

// ── Dead twisted tree: leafless, blackened, contorted ──────────────────
function DeadTree({ rot = 0 }) {
  const trunk = useMat("wood", { color: "#2e2618", roughness: 0.98 });
  const branch = useMat("wood", { color: "#241e12" });
  return (
    <group rotation-y={rot}>
      <DirtBase r={0.9} color="#2a2618" />
      <mesh position={[0, 1.2, 0]} rotation-z={0.08} castShadow>
        <cylinderGeometry args={[0.09, 0.14, 2.4, 6]} />
        <meshStandardMaterial {...trunk} />
      </mesh>
      {/* contorted branches */}
      {[0.6, -0.5, 1.7, -1.4].map((bx, i) => (
        <mesh key={i} position={[bx * 0.5, 1.6 + i * 0.18, 0]} rotation-z={bx} castShadow>
          <cylinderGeometry args={[0.03, 0.05, 1.1, 4]} />
          <meshStandardMaterial {...branch} />
        </mesh>
      ))}
      {/* a split top */}
      <mesh position={[0.1, 2.4, 0]} rotation-z={-0.5} castShadow>
        <cylinderGeometry args={[0.03, 0.05, 0.7, 4]} />
        <meshStandardMaterial {...branch} />
      </mesh>
    </group>
  );
}

// ── Ground decals: dark soil, mineral patch, radiation stain ───────────
// Flat translucent decals on the ground — they read as discoloration without
// adding geometry that blocks movement or sightlines.
function GroundDecal({ x, z, w, d, color, opacity = 0.5 }) {
  return (
    <mesh position={[x, 0.02, z]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color={color} roughness={0.95} transparent opacity={opacity} />
    </mesh>
  );
}

// ── Collapsed concrete slab with rebar (small, ravine-scaled) ──────────
function CollapsedSlab({ rot = 0 }) {
  const slab = useMat("concrete", { color: "#6a6258" });
  const slab2 = useMat("concrete", { color: "#58504a" });
  const rebar = useMat("metal", { color: "#4a3a28" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.3, 0]} rotation={[0.1, 0.2, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[2, 0.3, 1.4]} />
        <meshStandardMaterial {...slab} />
      </mesh>
      <mesh position={[0.7, 0.5, 0.4]} rotation={[0.3, 0.6, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.25, 0.7]} />
        <meshStandardMaterial {...slab2} />
      </mesh>
      {[-0.7, 0, 0.7].map((rx, i) => (
        <mesh key={i} position={[rx, 0.5, 0]} rotation={[0, 0, (i - 1) * 0.15]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.5, 4]} />
          <meshStandardMaterial {...rebar} />
        </mesh>
      ))}
      <DirtBase r={1.6} color="#2e2a22" />
    </group>
  );
}

// ── Broken pipe / metal debris ────────────────────────────────────────
function PipeDebris({ rot = 0 }) {
  const pipe = useMat("metal", { color: "#4a4438", roughness: 0.7, metalness: 0.2 });
  const scrap = useMat("metal", { color: "#3a342a" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.12, 0]} rotation-z={0.5} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.14, 1.1, 7]} />
        <meshStandardMaterial {...pipe} />
      </mesh>
      <mesh position={[0.4, 0.08, 0.2]} rotation={[0.3, 0.6, 0.1]} castShadow>
        <boxGeometry args={[0.3, 0.04, 0.2]} />
        <meshStandardMaterial {...scrap} />
      </mesh>
      <DirtBase r={0.7} color="#2a261c" />
    </group>
  );
}

// ── Drainage culvert: a dark pipe opening at a canyon wall base ─────────
// Sits at the wall face (z ≈ ±6.4) in a gap between wall rocks. The dark
// interior reads as a drainage outflow from the irradiated ravine.
function Culvert({ rot = 0 }) {
  const ring = useMat("concrete", { color: "#5a524a" });
  const pipe = useMat("metal", { color: "#1e1c18", roughness: 0.9, metalness: 0.1 });
  return (
    <group rotation-y={rot}>
      {/* concrete collar */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.6, 1, 10]} />
        <meshStandardMaterial {...ring} />
      </mesh>
      {/* dark interior — a short tube */}
      <mesh position={[0, 0.5, 0.05]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.42, 0.42, 0.9, 10]} />
        <meshStandardMaterial {...pipe} side={THREE.BackSide} />
      </mesh>
      {/* faint wet stain below the opening */}
      <GroundDecal x={0} z={-0.7} w={1.1} d={0.7} color="#2a3a30" opacity={0.45} />
    </group>
  );
}

// ── Ravine gate: a tall hazard threshold framing the ravine mouth ──────
// Two tall faded yellow-black posts spanned by a crossbeam carrying a large
// faded trefoil — reads as a danger threshold that funnels attention into
// the ravine and anchors the west entrance silhouette. Visual only; no collider.
function RavineGate({ rot = 0 }) {
  const tex = useMemo(() => makeTrefoilTexture(), []);
  const beam = useMat("wood", { color: "#3a3024" });
  return (
    <group rotation-y={rot}>
      {[-5, 5].map((z, i) => (
        <mesh key={i} position={[0, 1.6, z]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 3.2, 6]} />
          <meshStandardMaterial color="#6a5a28" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 3.2, 0]} castShadow>
        <boxGeometry args={[0.14, 0.14, 10.4]} />
        <meshStandardMaterial {...beam} />
      </mesh>
      <mesh position={[0, 2.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.9, 0.06]} />
        <meshStandardMaterial map={tex} color="#ffffff" roughness={0.9} />
      </mesh>
    </group>
  );
}

// ── Main dressing: west→east danger gradient along the ravine ──────────
// The ravine runs east-west along z≈0. Player enters west (x=-22, warning
// sign), the mutant spawns center (0,0), the fallen researcher is east (8,4),
// and the east exit is at (24,0). Canyon walls line z=±9/10; the open channel
// is roughly z∈[-6,6]. Dressing sits at the channel edges (|z| 4-5.5) to keep
// the central path and combat sightlines clear. A radius of ~3.5 around the
// mutant spawn (0,0) is kept free of tall props.
export default function QuietStretchDressing() {
  return (
    <group>
      {/* ═══ WEST ENTRANCE (x -22 → -16): dry rocky, warning markers ═══ */}
      <group position={[-21, 0, 0]}><RavineGate /></group>
      <group position={[-19, 0, -5.5]} rotation-y={0.4}><TrefoilSign /></group>
      <group position={[-20, 0, 5.5]} rotation-y={1.0}>
        <RockCluster />
      </group>
      <group position={[-17, 0, 5]} rotation-y={0.8}><DeadScrubDry /></group>
      <group position={[-15, 0, -5]} rotation-y={1.5}><DeadScrubDry rot={0.6} /></group>
      <group position={[-16, 0, 5.5]} rotation-y={0.2}><SurveyStake /></group>

      {/* ═══ MID-WEST (x -14 → -8): darker soil, survey gear, utility ═══ */}
      <GroundDecal x={-11} z={0} w={9} d={9} color="#3a3a2a" opacity={0.42} />
      <group position={[-13, 0, -4.5]} rotation-y={0.5}><SurveyTripod tipped /></group>
      <group position={[-11, 0, 4.5]} rotation-y={-0.4}><SampleCase /></group>
      <group position={[-9, 0, -5]} rotation-y={0.3}><JunctionBox /></group>
      <group position={[-10, 0, 5]} rotation-y={1.2}><SurveyStake rot={0.5} /></group>
      <group position={[-8, 0, -5]} rotation-y={0.6}><DeadScrubDry rot={1.1} /></group>
      <group position={[-7, 0, 5]} rotation-y={-0.2}><RavinePole lean={0.14} /></group>
      {/* drainage outflow in the south-wall gap between x=-10 and x=0 */}
      <group position={[-5, 0, 6.2]} rotation-y={Math.PI}><Culvert /></group>

      {/* ═══ CENTER (x -6 → 6): mutant haunt — mutated flora, rad stains ═══ */}
      {/* ground discoloration only near center; tall props kept to the edges */}
      <GroundDecal x={-4} z={4} w={3} d={3} color="#4a5a3e" opacity={0.32} />
      <GroundDecal x={2} z={-4} w={3.2} d={3} color="#4a5a3e" opacity={0.34} />
      <GroundDecal x={-2} z={-4} w={2.6} d={2.6} color="#3a5a56" opacity={0.4} />
      <GroundDecal x={3} z={5} w={2.6} d={2.6} color="#3a5a56" opacity={0.38} />
      <group position={[-6, 0, 4]} rotation-y={0.4}><DeadTree /></group>
      <group position={[-5, 0, -5]} rotation-y={1.0}><MutantScrub rot={0.7} /></group>
      <group position={[-3, 0, 5.5]} rotation-y={0.3}><MutantScrub rot={-0.4} /></group>
      <group position={[-5, 0, -4]} rotation-y={0.8}><PipeDebris /></group>
      <group position={[5, 0, -5]} rotation-y={1.4}><MutantScrub rot={1.0} /></group>
      <group position={[4, 0, 5.5]} rotation-y={-0.5}><MutantScrub rot={0.5} /></group>
      <group position={[6, 0, -4]} rotation-y={0.2}><DeadTree rot={0.8} /></group>

      {/* ═══ EAST (x 6 → 16): deep danger, corpse gear, deterioration ═══ */}
      <GroundDecal x={10} z={0} w={11} d={9} color="#323022" opacity={0.5} />
      <GroundDecal x={8} z={-3} w={3} d={3} color="#4a5a3e" opacity={0.36} />
      <GroundDecal x={12} z={4} w={3} d={3} color="#4a5a3e" opacity={0.36} />
      <GroundDecal x={10} z={-5} w={2.6} d={2.6} color="#3a5a56" opacity={0.42} />
      {/* the fallen researcher's survey gear, near the corpse at (8,4) */}
      <group position={[7, 0, -4]} rotation-y={-0.5}><SurveyTripod rot={0.4} /></group>
      <group position={[9, 0, -4.5]} rotation-y={0.6}><SampleCase rot={0.8} /></group>
      <group position={[10, 0, 5]} rotation-y={0.5}><MutantScrub rot={1.2} /></group>
      <group position={[12, 0, -5]} rotation-y={1.8}><MutantScrub rot={0.4} /></group>
      <group position={[13, 0, -4]} rotation-y={0.3}><DeadTree rot={1.2} /></group>
      <group position={[11, 0, 5]} rotation-y={-0.4}><CollapsedSlab /></group>
      <group position={[15, 0, -5]} rotation-y={0.7}><JunctionBox rot={0.4} /></group>
      {/* drainage outflow in the north-wall gap between x=10 and x=20 */}
      <group position={[15, 0, -6.2]}><Culvert /></group>

      {/* ═══ EAST EXIT (x 18 → 24): deteriorating infrastructure, exit ═══ */}
      <GroundDecal x={20} z={0} w={7} d={7} color="#323022" opacity={0.5} />
      <GroundDecal x={20} z={0} w={3} d={3} color="#4a5a3e" opacity={0.32} />
      <group position={[17, 0, 5]} rotation-y={0.2}><RavinePole broken /></group>
      <group position={[18, 0, -4]} rotation-y={0.6}><CollapsedSlab rot={0.5} /></group>
      <group position={[19, 0, -5]} rotation-y={0.5}><TrefoilSign rot={0.3} /></group>
      <group position={[20, 0, 5]}><HazardPost /></group>
      <group position={[20, 0, -5]} rotation-y={0.3}><HazardPost rot={0.4} /></group>
      <group position={[21, 0, 4]} rotation-y={0.9}><PipeDebris rot={0.6} /></group>
      <group position={[22, 0, -4]} rotation-y={1.1}><MutantScrub rot={0.8} /></group>
    </group>
  );
}

// ── Dry dead scrub (west, pre-mutation) ────────────────────────────────
// Distinct from MutantScrub: plain dry twigs, no green bulb, lighter color.
function DeadScrubDry({ rot = 0 }) {
  const mat = useMat("wood", { color: "#5a4a32", roughness: 0.98 });
  return (
    <group rotation-y={rot}>
      <DirtBase r={0.55} color="#4a3a24" />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.1, 0.3, Math.sin(a) * 0.1]} rotation={[0.4, a, 0.3]} castShadow>
            <cylinderGeometry args={[0.025, 0.04, 0.6, 4]} />
            <meshStandardMaterial {...mat} />
          </mesh>
        );
      })}
    </group>
  );
}

// ── Small dry rock cluster (entrance, "dry rocky terrain") ─────────────
function RockCluster({ rot = 0 }) {
  const mat = useMat("rock", { color: "#8a7e68", flatShading: true });
  const mat2 = useMat("rock", { color: "#6e6450", flatShading: true });
  return (
    <group rotation-y={rot}>
      <DirtBase r={1.2} color="#4a3e2c" />
      <mesh position={[0, 0.35, 0]} rotation={[0.4, 0.8, 0.2]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.6]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[0.6, 0.2, 0.3]} rotation={[0.2, 1.4, 0.6]} scale={0.5} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.6]} />
        <meshStandardMaterial {...mat2} />
      </mesh>
    </group>
  );
}