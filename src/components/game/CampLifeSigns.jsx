// Subtle animated "life-signs" for the Reservoir survivor camp — scavenged,
// improvised, survival-focused (distinct from Dry Gulch's more permanent
// trading-post feel). Visual only: no new colliders, interactables, NPCs,
// quests, flags, dialogue, or gameplay. Animation is low-frequency and cheap
// (a few sine-driven useFrame loops, no extra point lights). Mobile-friendly.
//
// Adds: gently moving tarp edges, a swaying slack cable, a cooking-pot steam
// wisp, campfire smoke + ember sparks, a flickering radio-equipment indicator,
// a lightly swaying hanging cloth, and small static props (tin cups, a repair
// kit, a fuel can, a packed bedroll clutter) that imply recent human activity.
// Existing campfire, radio shack, shrine, shelters, workbenches, storage, and
// all landmarks/interactables are untouched.
import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useMat } from "@/game/materials";
import { DirtBase } from "./DetailKit";

// soft round puff texture for smoke/steam
function makePuffTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Smoke / steam wisp: a few soft puffs rising and fading, recycled ────
function SmokeWisp({ count = 4, color = "#9a9088", rise = 0.28, spread = 0.3, baseY = 1.2, scaleMax = 1.1, peak = 0.13 }) {
  const tex = useMemo(makePuffTexture, []);
  const refs = useRef([]);
  const state = useMemo(
    () => Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * spread,
      z: (Math.random() - 0.5) * spread,
      life: Math.random() * 4,
      max: 4 + Math.random() * 2.5,
      sc: 0.3 + Math.random() * 0.3,
    })),
    [count, spread]
  );
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    state.forEach((p, i) => {
      p.life += dt;
      if (p.life > p.max) {
        p.life = 0;
        p.x = (Math.random() - 0.5) * spread;
        p.z = (Math.random() - 0.5) * spread;
        p.sc = 0.3 + Math.random() * 0.3;
      }
      const m = refs.current[i];
      if (!m) return;
      const k = p.life / p.max;
      m.position.set(p.x + Math.sin(t * 0.5 + i) * 0.05, baseY + p.life * rise, p.z);
      m.scale.setScalar(p.sc + k * scaleMax);
      m.material.opacity = (1 - k) * peak;
    });
  });
  return (
    <group>
      {state.map((_, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={tex} color={color} transparent opacity={peak} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

// ── Ember sparks: tiny bright points rising fast from the campfire ─────
function EmberSpark({ count = 4, baseY = 0.4, spread = 0.25 }) {
  const refs = useRef([]);
  const state = useMemo(
    () => Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * spread,
      z: (Math.random() - 0.5) * spread,
      life: Math.random() * 1.4,
      max: 1.1 + Math.random() * 0.8,
      sc: 0.02 + Math.random() * 0.02,
    })),
    [count, spread]
  );
  useFrame((s, dt) => {
    state.forEach((p, i) => {
      p.life += dt;
      if (p.life > p.max) {
        p.life = 0;
        p.x = (Math.random() - 0.5) * spread;
        p.z = (Math.random() - 0.5) * spread;
        p.sc = 0.02 + Math.random() * 0.02;
      }
      const m = refs.current[i];
      if (!m) return;
      const k = p.life / p.max;
      m.position.set(p.x, baseY + p.life * 0.5, p.z);
      m.scale.setScalar(p.sc * (1 - k * 0.5));
      m.material.opacity = (1 - k) * 0.8;
    });
  });
  return (
    <group>
      {state.map((_, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)}>
          <sphereGeometry args={[1, 4, 4]} />
          <meshBasicMaterial color="#ff9a3a" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

// ── Swaying tarp edge: a tarp flap on a pole that billows gently ────────
function SwayingTarp({ phase = 0 }) {
  const ref = useRef();
  const tarp = useMat("plastic", { color: "#7a6e4a", roughness: 0.9 });
  const pole = useMat("wood", { color: "#4a3a24" });
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.x = -0.25 + Math.sin(s.clock.elapsedTime * 0.5 + phase) * 0.06;
  });
  return (
    <group>
      <mesh position={[0, 1, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 2, 5]} />
        <meshStandardMaterial {...pole} />
      </mesh>
      <group ref={ref} position={[0, 1.9, 0]}>
        <mesh position={[0, -0.12, 0.32]} castShadow>
          <boxGeometry args={[1.3, 0.55, 0.03]} />
          <meshStandardMaterial {...tarp} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

// ── Slack cable: a thin overhead line that sways in the wind ────────────
function SlackCable({ from, to, y = 2.2, phase = 0 }) {
  const ref = useRef();
  const mat = useMat("metal", { color: "#2a2520", roughness: 0.8, metalness: 0.1 });
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.sqrt(dx * dx + dz * dz);
  const midX = (from[0] + to[0]) / 2;
  const midZ = (from[1] + to[1]) / 2;
  const angle = Math.atan2(dx, dz);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.z = Math.sin(s.clock.elapsedTime * 0.5 + phase) * 0.02;
  });
  return (
    <group ref={ref} position={[midX, y, midZ]} rotation-y={angle}>
      <mesh rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.01, 0.01, len, 4]} />
        <meshStandardMaterial {...mat} />
      </mesh>
    </group>
  );
}

// ── Cooking pot: small scavenged pot with a steam wisp ────────────────
function CookingPot({ rot = 0 }) {
  const metal = useMat("metal", { color: "#3a3530" });
  const dark = useMat("metal", { color: "#2a2520" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.15, 0.22, 8]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      {[-1, 1].map((s, i) => (
        <mesh key={i} position={[s * 0.2, 0.18, 0]} rotation-x={Math.PI / 2} castShadow>
          <torusGeometry args={[0.04, 0.01, 4, 8, Math.PI]} />
          <meshStandardMaterial {...dark} />
        </mesh>
      ))}
      <mesh position={[0, 0.21, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.03, 8]} />
        <meshStandardMaterial color="#5a4a3a" roughness={0.9} />
      </mesh>
      <SmokeWisp count={3} color="#c8c0b0" rise={0.4} spread={0.1} baseY={0.28} scaleMax={0.45} peak={0.1} />
    </group>
  );
}

// ── Radio blinker: a small indicator light on the field radio ─────────
function RadioBlinker({ phase = 0 }) {
  const ref = useRef();
  useFrame((s) => {
    if (!ref.current) return;
    const t = s.clock.elapsedTime + phase;
    // slow, irregular on/off — scavenged equipment
    const on = Math.sin(t * 2.3) > 0.55 ? 1 : 0.12;
    ref.current.material.emissiveIntensity = on;
  });
  return (
    <mesh ref={ref} position={[0, 0.5, 0]}>
      <boxGeometry args={[0.04, 0.04, 0.02]} />
      <meshStandardMaterial color="#2a8a7a" emissive="#2a8a7a" emissiveIntensity={0.5} />
    </mesh>
  );
}

// ── Hanging cloth: a cloth on a slack line that sways ──────────────────
function HangingCloth({ phase = 0 }) {
  const ref = useRef();
  const cloth = useMat("plastic", { color: "#6a5a44", roughness: 0.95 });
  const line = useMat("metal", { color: "#3a3530", roughness: 0.8 });
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.z = Math.sin(s.clock.elapsedTime * 0.5 + phase) * 0.05;
  });
  return (
    <group>
      <mesh position={[-0.6, 1, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.04, 1.8, 5]} />
        <meshStandardMaterial {...line} />
      </mesh>
      <mesh position={[0.6, 1, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.04, 1.8, 5]} />
        <meshStandardMaterial {...line} />
      </mesh>
      <mesh position={[0, 1.75, 0]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.008, 0.008, 1.4, 4]} />
        <meshStandardMaterial {...line} />
      </mesh>
      <group ref={ref} position={[0, 1.72, 0]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <boxGeometry args={[0.5, 0.55, 0.02]} />
          <meshStandardMaterial {...cloth} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

// ── Small static props implying recent human activity ─────────────────
function TinCup({ rot = 0 }) {
  const ceramic = useMat("plastic", { color: "#8a7a68", roughness: 0.6 });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.05, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.04, 0.1, 7]} />
        <meshStandardMaterial {...ceramic} />
      </mesh>
      <mesh position={[0.06, 0.05, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.035, 0.01, 4, 8]} />
        <meshStandardMaterial {...ceramic} />
      </mesh>
    </group>
  );
}

function RepairKit({ rot = 0 }) {
  const cloth = useMat("plastic", { color: "#5a4a3a", roughness: 0.9 });
  const metal = useMat("metal", { color: "#4a4438" });
  return (
    <group rotation-y={rot}>
      {/* folded cloth patch */}
      <mesh position={[0, 0.04, 0]} rotation-z={0.1} castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.06, 0.22]} />
        <meshStandardMaterial {...cloth} />
      </mesh>
      {/* small tool / part */}
      <mesh position={[0.2, 0.03, 0.05]} rotation-y={0.5} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.18, 5]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <DirtBase r={0.35} color="#2e2620" />
    </group>
  );
}

function FuelCan({ rot = 0 }) {
  const metal = useMat("metal", { color: "#5a4a38" });
  const cap = useMat("metal", { color: "#3a3530" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.36, 0.18]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0.1, 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.08, 5]} />
        <meshStandardMaterial {...cap} />
      </mesh>
      {/* patched seam — a thin strip */}
      <mesh position={[0, 0.18, 0.091]}>
        <boxGeometry args={[0.26, 0.04, 0.01]} />
        <meshStandardMaterial color="#3a3530" roughness={0.8} />
      </mesh>
      <DirtBase r={0.3} />
    </group>
  );
}

function PackClutter({ rot = 0 }) {
  const fabric = useMat("plastic", { color: "#5a4a3a", roughness: 0.9 });
  const strap = useMat("plastic", { color: "#2a2218" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.44, 0.3]} />
        <meshStandardMaterial {...fabric} />
      </mesh>
      {/* rolled top */}
      <mesh position={[0, 0.5, 0]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.42, 7]} />
        <meshStandardMaterial {...fabric} />
      </mesh>
      {/* strap */}
      <mesh position={[0, 0.3, 0.16]} castShadow>
        <boxGeometry args={[0.3, 0.3, 0.03]} />
        <meshStandardMaterial {...strap} />
      </mesh>
    </group>
  );
}

// ── Main: positions all life-signs around the existing camp ───────────
// Existing camp landmarks (DO NOT MOVE): shack (-42,22), campfire (-34,20),
// camp radio (-36,19), shrine (-31,23), Coil NPC (-38,27), wreck (-38,15),
// crate (-33,16), barrel (-31.5,17). Existing dressing shelters sit at
// (-46,18), (-35,25.5), (-28,26). All life-signs sit in gaps; no colliders.
export default function CampLifeSigns() {
  return (
    <group>
      {/* swaying tarp edges on two shelter fronts */}
      <group position={[-46, 0, 18.9]} rotation-y={0.3}><SwayingTarp phase={0.2} /></group>
      <group position={[-35, 0, 26.4]} rotation-y={-0.4}><SwayingTarp phase={1.6} /></group>

      {/* slack cables swaying between shack and camp area */}
      <SlackCable from={[-40, 22]} to={[-36, 20]} y={2.3} phase={0.4} />
      <SlackCable from={[-42, 22]} to={[-44, 19]} y={2.3} phase={1.9} />

      {/* cooking pot + steam at the campfire edge */}
      <group position={[-33.4, 0, 19.6]} rotation-y={0.4}><CookingPot rot={-0.3} /></group>

      {/* campfire smoke + embers above the fire */}
      <group position={[-34, 0, 20]}>
        <SmokeWisp count={4} color="#b0a898" rise={0.3} spread={0.28} baseY={0.9} scaleMax={1.3} peak={0.12} />
        <EmberSpark count={4} baseY={0.4} spread={0.22} />
      </group>

      {/* radio equipment indicator flicker on the field radio */}
      <group position={[-35.8, 0, 18.9]}><RadioBlinker phase={0.7} /></group>

      {/* lightly swaying hanging cloth near the SE shelter */}
      <group position={[-27, 0, 26]} rotation-y={0.4}><HangingCloth phase={1.1} /></group>

      {/* small props — recent human activity */}
      <group position={[-32, 0, 20.6]} rotation-y={0.3}><TinCup rot={0.4} /></group>
      <group position={[-31.4, 0, 19.9]} rotation-y={-0.5}><TinCup rot={1.2} /></group>
      <group position={[-43.6, 0, 24.6]} rotation-y={0.4}><RepairKit rot={0.3} /></group>
      <group position={[-45.6, 0, 21.6]} rotation-y={-0.3}><FuelCan rot={0.5} /></group>
      <group position={[-35.6, 0, 22.6]} rotation-y={0.6}><PackClutter rot={-0.4} /></group>
    </group>
  );
}