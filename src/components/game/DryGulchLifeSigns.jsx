// Subtle animated "life-signs" for Dry Gulch — signs of an inhabited but tired
// frontier settlement. Visual only: no new colliders, interactables, NPCs,
// quests, flags, dialogue, or gameplay. All animation is low-frequency and
// cheap (a few sine-driven useFrame loops + a couple of flickering point
// lights). Mobile-friendly, low-poly, reusing the shared weathered materials.
//
// Adds: gently swaying hanging signs + awnings, a slowly idling generator fan
// with smoke, smoke/heat wisps above the campfire, occasional flickering lamp
// lights, lightly swaying slack cables + a laundry line, and small static
// ambient props (tools, mugs, jerry cans, a sawhorse, a bucket) that imply
// recent human activity. Existing landmarks (Cactus Bar, Company row, storage
// shed, water tower, campfire, town board, wire relay) are untouched.
import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useMat } from "@/game/materials";
import { DirtBase } from "./DetailKit";

// ── small faded sign texture (local copy to keep this file standalone) ──
function makeSignTexture(text, bgColor) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = bgColor || "#6a5438";
  x.fillRect(0, 0, 256, 128);
  x.strokeStyle = "rgba(40,30,18,0.25)";
  x.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const y = (i / 6) * 128 + Math.random() * 6;
    x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke();
  }
  x.font = "bold 40px monospace";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "rgba(40,28,16,0.35)";
  x.fillText(text, 128, 66);
  x.fillStyle = "rgba(170,140,90,0.3)";
  x.fillText(text, 128, 64);
  for (let i = 0; i < 36; i++) {
    x.fillStyle = `rgba(40,30,20,${0.08 + Math.random() * 0.12})`;
    x.beginPath(); x.arc(Math.random() * 256, Math.random() * 128, 1 + Math.random() * 3, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// soft round puff texture for smoke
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

// ── Hanging sign: board on two chains from a beam, sways in the breeze ──
function HangingSign({ text, bgColor, phase = 0 }) {
  const ref = useRef();
  const wood = useMat("wood", { color: "#5a4a36" });
  const chain = useMat("metal", { color: "#3a3530", roughness: 0.7, metalness: 0.3 });
  const tex = useMemo(() => makeSignTexture(text, bgColor), [text, bgColor]);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.z = Math.sin(s.clock.elapsedTime * 0.8 + phase) * 0.035;
  });
  return (
    <group>
      {/* support beam */}
      <mesh position={[0, 2.5, 0]} castShadow>
        <boxGeometry args={[1.1, 0.08, 0.1]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <group ref={ref} position={[0, 2.46, 0]}>
        {/* two chains */}
        {[-0.35, 0.35].map((x, i) => (
          <mesh key={i} position={[x, -0.3, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.6, 4]} />
            <meshStandardMaterial {...chain} />
          </mesh>
        ))}
        {/* sign board */}
        <mesh position={[0, -0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.36, 0.05]} />
          <meshStandardMaterial map={tex} color="#ffffff" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

// ── Hanging awning flap: a canvas strip that billows slightly ──────────
function HangingAwning({ phase = 0 }) {
  const ref = useRef();
  const canvas = useMat("plastic", { color: "#8a7a5a", roughness: 0.9 });
  const wood = useMat("wood", { color: "#4a3a28" });
  useFrame((s) => {
    if (!ref.current) return;
    const t = s.clock.elapsedTime;
    ref.current.rotation.x = -0.15 + Math.sin(t * 0.6 + phase) * 0.05;
  });
  return (
    <group>
      {/* fixed top rail attached to a building face */}
      <mesh position={[0, 2.4, 0]} castShadow>
        <boxGeometry args={[1.6, 0.06, 0.08]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <group ref={ref} position={[0, 2.4, 0.04]}>
        {/* angled canvas flap */}
        <mesh position={[0, -0.3, 0.18]} castShadow>
          <boxGeometry args={[1.6, 0.6, 0.03]} />
          <meshStandardMaterial {...canvas} />
        </mesh>
        {/* support rod */}
        <mesh position={[0, -0.55, 0.34]} castShadow>
          <cylinderGeometry args={[0.015, 0.015, 0.4, 4]} />
          <meshStandardMaterial {...wood} />
        </mesh>
      </group>
    </group>
  );
}

// ── Smoke / heat wisp: a few soft puffs rising and fading, recycled ─────
function SmokeWisp({ count = 4, color = "#9a9088", rise = 0.28, spread = 0.35, baseY = 1.4, scaleMax = 1.1, peak = 0.14 }) {
  const tex = useMemo(makePuffTexture, []);
  const refs = useRef([]);
  const state = useMemo(
    () => Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * spread,
      z: (Math.random() - 0.5) * spread,
      life: Math.random() * 4,
      max: 4 + Math.random() * 2.5,
      sc: 0.3 + Math.random() * 0.3,
      drift: 0.1 + Math.random() * 0.15,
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
        <mesh
          key={i}
          ref={(el) => (refs.current[i] = el)}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={tex} color={color} transparent opacity={peak} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

// ── Idle generator: box body + slowly spinning fan disc + exhaust smoke ─
function IdleGenerator({ rot = 0, phase = 0 }) {
  const fanRef = useRef();
  const body = useMat("metal", { color: "#5a4a38" });
  const rust = useMat("metal", { color: "#7a4a28" });
  const pipe = useMat("metal", { color: "#4a4438" });
  useFrame((s) => {
    if (!fanRef.current) return;
    fanRef.current.rotation.z = s.clock.elapsedTime * (0.6 + phase * 0.1);
  });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.9, 0.7]} />
        <meshStandardMaterial {...body} />
      </mesh>
      <mesh position={[0, 0.45, 0.36]} castShadow>
        <boxGeometry args={[0.4, 0.3, 0.02]} />
        <meshStandardMaterial {...rust} />
      </mesh>
      {/* spinning fan disc on top */}
      <group ref={fanRef} position={[0, 1.0, 0]}>
        <mesh position={[0, 0.02, 0]} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.03, 8]} />
          <meshStandardMaterial {...body} />
        </mesh>
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.12, 0.03, Math.sin(a) * 0.12]} rotation-y={a} castShadow>
              <boxGeometry args={[0.16, 0.02, 0.04]} />
              <meshStandardMaterial {...rust} />
            </mesh>
          );
        })}
      </group>
      {/* exhaust pipe */}
      <mesh position={[0.25, 1.25, 0]} rotation-z={0.3} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.5, 5]} />
        <meshStandardMaterial {...pipe} />
      </mesh>
      <SmokeWisp count={3} color="#8a8478" rise={0.32} spread={0.18} baseY={1.5} scaleMax={0.9} peak={0.1} />
      <DirtBase r={0.8} />
    </group>
  );
}

// ── Flickering lamp: a post lamp with a warm point light that flickers ──
function FlickeringLamp({ phase = 0 }) {
  const lightRef = useRef();
  const bulbRef = useRef();
  const post = useMat("wood", { color: "#4a3a24" });
  const metal = useMat("metal", { color: "#5a5048" });
  useFrame((s) => {
    const t = s.clock.elapsedTime + phase;
    let v = 0.7 + 0.22 * Math.sin(t * 7.3) + 0.14 * Math.sin(t * 13.1 + 1.3);
    // occasional brief dim
    if (Math.sin(t * 2.7 + phase) > 0.97) v *= 0.4;
    v = Math.max(0.25, v);
    if (lightRef.current) lightRef.current.intensity = v;
    if (bulbRef.current) bulbRef.current.material.emissiveIntensity = 0.6 + v * 0.5;
  });
  return (
    <group>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.07, 2.2, 5]} />
        <meshStandardMaterial {...post} />
      </mesh>
      <mesh position={[0, 2.25, 0]} castShadow>
        <boxGeometry args={[0.16, 0.16, 0.16]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh ref={bulbRef} position={[0, 2.25, 0]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#ffd9a0" emissive="#ffb866" emissiveIntensity={0.9} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 2.25, 0]} color="#ffb866" intensity={0.7} distance={7} decay={2} castShadow={false} />
    </group>
  );
}

// ── Slack cable: a thin overhead line that sways slightly in the wind ──
function SlackCable({ from, to, y = 5.2, phase = 0 }) {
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
    ref.current.rotation.z = Math.sin(s.clock.elapsedTime * 0.5 + phase) * 0.015;
  });
  return (
    <group ref={ref} position={[midX, y, midZ]} rotation-y={angle}>
      <mesh rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.012, 0.012, len, 4]} />
        <meshStandardMaterial {...mat} />
      </mesh>
    </group>
  );
}

// ── Laundry line: a clothesline with hanging cloths that sway ──────────
function LaundryLine({ from, to, y = 2 }) {
  const clothRefs = useRef([]);
  const line = useMat("metal", { color: "#3a3530", roughness: 0.8 });
  const cloths = useMemo(
    () =>
      Array.from({ length: 4 }, (_, i) => ({
        u: 0.18 + i * 0.2,
        phase: Math.random() * Math.PI * 2,
        color: ["#8a8a7a", "#7a6a5a", "#9a8a6a", "#6a7a6a"][i % 4],
        w: 0.3 + Math.random() * 0.1,
      })),
    []
  );
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    cloths.forEach((c, i) => {
      const m = clothRefs.current[i];
      if (!m) return;
      m.rotation.z = Math.sin(t * 0.6 + c.phase) * 0.06;
    });
  });
  return (
    <group>
      {/* end posts */}
      {[from, to].map((p, i) => (
        <mesh key={i} position={[p[0], y / 2, p[1]]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, y, 5]} />
          <meshStandardMaterial {...line} />
        </mesh>
      ))}
      {/* the line */}
      <group position={[(from[0] + to[0]) / 2, y, (from[1] + to[1]) / 2]} rotation-y={Math.atan2(dx, dz)}>
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.008, 0.008, Math.sqrt(dx * dx + dz * dz), 4]} />
          <meshStandardMaterial {...line} />
        </mesh>
      </group>
      {/* hanging cloths */}
      {cloths.map((c, i) => {
        const px = from[0] + dx * c.u;
        const pz = from[1] + dz * c.u;
        return (
          <group key={i} ref={(el) => (clothRefs.current[i] = el)} position={[px, y - 0.02, pz]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <boxGeometry args={[c.w, 0.42, 0.02]} />
              <meshStandardMaterial color={c.color} roughness={0.95} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// ── Small static ambient props implying recent human activity ──────────
function ToolSet({ rot = 0 }) {
  const wood = useMat("wood", { color: "#5a4a30" });
  const metal = useMat("metal", { color: "#6a5a48" });
  return (
    <group rotation-y={rot}>
      {/* hammer: handle + head */}
      <mesh position={[0, 0.04, 0]} rotation-z={0.5} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.3, 5]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <mesh position={[0.06, 0.16, 0]} rotation-z={0.5} castShadow>
        <boxGeometry args={[0.12, 0.06, 0.05]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      {/* wrench */}
      <mesh position={[0.22, 0.03, 0.12]} rotation-y={0.6} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.28, 5]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <DirtBase r={0.4} color="#2e2620" />
    </group>
  );
}

function Mug({ rot = 0 }) {
  const ceramic = useMat("plastic", { color: "#9a8a78", roughness: 0.6 });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.045, 0.12, 8]} />
        <meshStandardMaterial {...ceramic} />
      </mesh>
      <mesh position={[0.07, 0.06, 0]} rotation-x={Math.PI / 2} castShadow>
        <torusGeometry args={[0.04, 0.012, 5, 10]} />
        <meshStandardMaterial {...ceramic} />
      </mesh>
    </group>
  );
}

function JerryCan({ rot = 0 }) {
  const metal = useMat("metal", { color: "#6a5040" });
  const cap = useMat("metal", { color: "#3a3530" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.44, 0.22]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0.12, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.1, 5]} />
        <meshStandardMaterial {...cap} />
      </mesh>
      <DirtBase r={0.4} />
    </group>
  );
}

function Sawhorse({ rot = 0 }) {
  const wood = useMat("wood", { color: "#6a5438" });
  return (
    <group rotation-y={rot}>
      {/* plank top */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.9, 0.06, 0.12]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* X legs */}
      {[-0.3, 0.3].map((x, i) => (
        <mesh key={i} position={[x, 0.25, 0]} rotation-z={i === 0 ? 0.5 : -0.5} castShadow>
          <boxGeometry args={[0.05, 0.5, 0.05]} />
          <meshStandardMaterial {...wood} />
        </mesh>
      ))}
    </group>
  );
}

function Bucket({ rot = 0 }) {
  const metal = useMat("metal", { color: "#5a5048" });
  return (
    <group rotation-y={rot}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.11, 0.32, 8]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0, 0.34, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.13, 0.012, 5, 12]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <DirtBase r={0.3} />
    </group>
  );
}

// ── Main: positions all life-signs around existing Dry Gulch landmarks ─
// Existing landmarks (DO NOT MOVE): Cactus Bar shack (14,6), quartermaster
// (16,-4), Company shacks (-14,6)/(-14,-4), storage shed (4,-12), wire relay
// (-20,-10), campfire (0,2), town board (-3,3), water tower dressing (20,2),
// wreck (2,20). All life-signs sit in gaps; none add colliders.
export default function DryGulchLifeSigns() {
  return (
    <group>
      {/* swaying hanging signs on the commercial front */}
      <group position={[13.2, 0, 8.6]} rotation-y={-0.3}><HangingSign text="BAR" bgColor="#6a4830" phase={0.4} /></group>
      <group position={[15.2, 0, 0.4]} rotation-y={0.4}><HangingSign text="GOODS" bgColor="#5a4a30" phase={1.7} /></group>
      <group position={[-13.2, 0, 8.8]} rotation-y={0.15}><HangingSign text="CO." bgColor="#4a4a3a" phase={2.6} /></group>

      {/* swaying awning flaps on building faces */}
      <group position={[12, 0, 9.6]} rotation-y={Math.PI}><HangingAwning phase={0.2} /></group>
      <group position={[-13, 0, 9.6]} rotation-y={Math.PI}><HangingAwning phase={1.4} /></group>

      {/* idling generator near the campfire / cooking area + its smoke */}
      <group position={[3.2, 0, -0.8]} rotation-y={0.6}><IdleGenerator rot={-0.3} phase={0.3} /></group>
      {/* smoke wisp above the town campfire */}
      <group position={[0, 0, 2]}><SmokeWisp count={4} color="#b0a898" rise={0.3} spread={0.3} baseY={1.2} scaleMax={1.3} peak={0.12} /></group>

      {/* flickering practical lamps (warm, low intensity) */}
      <group position={[13, 0, 10.2]}><FlickeringLamp phase={0.1} /></group>
      <group position={[-3, 0, 4.6]}><FlickeringLamp phase={2.2} /></group>

      {/* lightly swaying slack cables alongside the pole runs */}
      <SlackCable from={[8, 10]} to={[8, -6]} y={5.25} phase={0.5} />
      <SlackCable from={[-6, 10]} to={[-6, -6]} y={5.25} phase={1.8} />

      {/* laundry line behind the east residence */}
      <LaundryLine from={[-7, 17]} to={[-1, 17]} y={2} />

      {/* small ambient props — recent human activity */}
      <group position={[11.4, 0, 1.6]} rotation-y={0.3}><ToolSet rot={0.4} /></group>
      <group position={[13.6, 0.82, 1.1]} rotation-y={0.8}><Mug rot={0.3} /></group>
      <group position={[13.8, 0, 1.1]} rotation-y={-0.4}><Mug rot={1.2} /></group>
      <group position={[-17, 0, -13]} rotation-y={0.5}><JerryCan rot={0.2} /></group>
      <group position={[2.2, 0, -8]} rotation-y={0.2}><Sawhorse rot={-0.3} /></group>
      <group position={[1.4, 0, 1.2]} rotation-y={0.4}><Bucket rot={0.6} /></group>
      <group position={[14.2, 0, 1.8]} rotation-y={0.6}><Bucket rot={-0.4} /></group>
    </group>
  );
}