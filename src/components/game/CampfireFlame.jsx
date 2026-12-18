// Stylized animated campfire flame — 3D flame tongues with vertex deformation.
// Each tongue is a shaped plane (narrowed to a pointed tip) with per-vertex
// wavy displacement that curls and sways more at the top than the base,
// plus independent scale (stretch/collapse) and rotation (lean) animation.
// Multiple tongues at different Y rotations form a 3D cluster readable
// from all angles. Layered dark orange outer, bright orange middle,
// yellow-white inner core. Additive blending creates a glowing overlap.
import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import ParticleEmitter from "./ParticleEmitter";

// ── Ember particles: small bright orange sparks rising from the flame base ──
function spawnEmber(i, count) {
  const a = Math.random() * Math.PI * 2;
  const r = Math.random() * 0.15;
  return {
    pos: [Math.cos(a) * r, 0.15 + Math.random() * 0.1, Math.sin(a) * r],
    vel: [(Math.random() - 0.5) * 0.15, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.15],
    scale: 0.5 + Math.random() * 0.8,
    opacity: 0.6 + Math.random() * 0.4,
    life: 1.5 + Math.random() * 2,
  };
}
function updateEmber(p, dt) {
  p.pos[0] += p.vel[0] * dt;
  p.pos[1] += p.vel[1] * dt;
  p.pos[2] += p.vel[2] * dt;
  p.vel[1] *= 0.98;
  p.vel[0] += (Math.random() - 0.5) * 0.02;
  p.vel[2] += (Math.random() - 0.5) * 0.02;
  p.life -= dt;
  p.scale *= 0.997;
}

// ── Bright sparks: occasional brighter, faster, higher particles ──
function spawnSpark(i, count) {
  const a = Math.random() * Math.PI * 2;
  const r = Math.random() * 0.1;
  return {
    pos: [Math.cos(a) * r, 0.2, Math.sin(a) * r],
    vel: [(Math.random() - 0.5) * 0.2, 0.5 + Math.random() * 0.5, (Math.random() - 0.5) * 0.2],
    scale: 0.8 + Math.random() * 0.6,
    opacity: 0.8 + Math.random() * 0.2,
    life: 2 + Math.random() * 1.5,
  };
}
function updateSpark(p, dt) {
  p.pos[0] += p.vel[0] * dt;
  p.pos[1] += p.vel[1] * dt;
  p.pos[2] += p.vel[2] * dt;
  p.vel[1] *= 0.99;
  p.vel[0] += (Math.random() - 0.5) * 0.03;
  p.vel[2] += (Math.random() - 0.5) * 0.03;
  p.life -= dt;
  p.scale *= 0.998;
}

// ── Smoke: translucent gray puffs rising from the top of the flame ──
function spawnSmoke(i, count) {
  const a = Math.random() * Math.PI * 2;
  const r = Math.random() * 0.12;
  return {
    pos: [Math.cos(a) * r, 0.55 + Math.random() * 0.2, Math.sin(a) * r],
    vel: [(Math.random() - 0.5) * 0.05, 0.12 + Math.random() * 0.08, (Math.random() - 0.5) * 0.05],
    scale: 1 + Math.random() * 0.5,
    opacity: 0.15,
    life: 2.5 + Math.random() * 2,
  };
}
function updateSmoke(p, dt, t) {
  p.pos[0] += p.vel[0] * dt;
  p.pos[1] += p.vel[1] * dt;
  p.pos[2] += p.vel[2] * dt;
  p.scale += dt * 0.8;
  p.vel[1] *= 0.99;
  p.vel[0] += Math.sin(t * 0.5 + p.pos[1]) * 0.005;
  p.life -= dt;
}

// Base flame tongue geometry: a plane narrowed to a pointed tip at the top.
function makeFlameGeometry() {
  const geo = new THREE.PlaneGeometry(1, 1, 2, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // -0.5 (bottom) to 0.5 (top)
    const ny = y + 0.5; // 0 (bottom) to 1 (top)
    // Flame silhouette: full width at base, narrowing to pointed tip
    const widthFactor = Math.pow(1 - ny, 0.5);
    pos.setX(i, x * widthFactor);
  }
  pos.needsUpdate = true;
  return geo;
}

function FlameTongue({ baseGeo, h, w, rotY, lean, color, speed, phase, opacity }) {
  const ref = useRef();
  const { geometry, basePos } = useMemo(() => {
    const geo = baseGeo.clone();
    return { geometry: geo, basePos: Float32Array.from(geo.attributes.position.array) };
  }, [baseGeo]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const mesh = ref.current;
    if (!mesh) return;

    const pos = geometry.attributes.position;
    const arr = pos.array;

    // Per-vertex deformation: curl + wave, more pronounced toward the tip
    for (let i = 0; i < arr.length; i += 3) {
      const baseX = basePos[i];
      const baseZ = basePos[i + 2];
      const baseY = basePos[i + 1];
      const ny = baseY + 0.5;

      const curl = Math.sin(t * speed + ny * 4 + phase) * 0.14 * ny * ny;
      const wave = Math.sin(t * speed * 1.7 + ny * 8 + phase * 1.3) * 0.04 * ny;
      arr[i] = baseX + curl + wave;
      arr[i + 2] = baseZ + Math.cos(t * speed * 0.9 + ny * 5 + phase) * 0.05 * ny * ny;
    }
    pos.needsUpdate = true;

    // Stretch and collapse cycle
    const stretchCycle = Math.sin(t * speed * 0.35 + phase);
    const stretch = 0.7 + (stretchCycle + 1) * 0.3; // 0.7 to 1.3
    const widthPulse = 1 + Math.sin(t * speed * 0.6 + phase * 1.5) * 0.1;

    mesh.scale.set(w * widthPulse, h * stretch, 1);
    mesh.rotation.z = lean + Math.sin(t * speed * 0.25 + phase) * 0.1;
    mesh.rotation.y = rotY + Math.sin(t * speed * 0.15 + phase) * 0.08;
  });

  return (
    <mesh ref={ref} geometry={geometry} position={[0, h / 2, 0]} rotation={[0, rotY, lean]}>
      <meshBasicMaterial
        color={color}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
        toneMapped={false}
        opacity={opacity}
      />
    </mesh>
  );
}

export default function CampfireFlame() {
  const baseGeo = useMemo(() => makeFlameGeometry(), []);
  const smokeGeo = useMemo(() => new THREE.PlaneGeometry(0.15, 0.15), []);
  const lightRef = useRef();

  const tongues = useMemo(() => [
    // Outer — dark orange, larger, slower
    { h: 0.9, w: 0.38, rotY: 0, lean: -0.12, color: "#cc5018", speed: 2.0, phase: 0.0, opacity: 0.4 },
    { h: 0.85, w: 0.34, rotY: Math.PI / 4, lean: 0.08, color: "#cc5018", speed: 2.4, phase: 1.1, opacity: 0.4 },
    { h: 0.95, w: 0.4, rotY: Math.PI / 2, lean: -0.06, color: "#d05820", speed: 1.8, phase: 2.2, opacity: 0.35 },
    { h: 0.82, w: 0.32, rotY: (3 * Math.PI) / 4, lean: 0.1, color: "#cc5018", speed: 2.6, phase: 0.5, opacity: 0.4 },
    // Middle — bright orange
    { h: 0.7, w: 0.26, rotY: Math.PI / 6, lean: -0.04, color: "#ff8028", speed: 3.0, phase: 1.5, opacity: 0.6 },
    { h: 0.65, w: 0.23, rotY: Math.PI / 2, lean: 0.06, color: "#ff8828", speed: 3.4, phase: 0.3, opacity: 0.6 },
    { h: 0.72, w: 0.27, rotY: (5 * Math.PI) / 6, lean: -0.08, color: "#ff8028", speed: 2.8, phase: 2.8, opacity: 0.55 },
    // Inner — yellow-white core
    { h: 0.5, w: 0.18, rotY: 0, lean: 0.0, color: "#ffdd60", speed: 4.0, phase: 0.7, opacity: 0.8 },
    { h: 0.45, w: 0.15, rotY: Math.PI / 2, lean: 0.04, color: "#ffee80", speed: 4.5, phase: 1.8, opacity: 0.85 },
  ], []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (lightRef.current) {
      lightRef.current.intensity = 1.8 + Math.sin(t * 5.2) * 0.35 + Math.sin(t * 7.7) * 0.2;
    }
  });

  return (
    <group position={[0, 0.12, 0]}>
      {tongues.map((cfg, i) => (
        <FlameTongue key={i} baseGeo={baseGeo} {...cfg} />
      ))}
      <ParticleEmitter count={14} spawn={spawnEmber} update={updateEmber} material={{ color: "#ff7020" }} />
      <ParticleEmitter count={4} spawn={spawnSpark} update={updateSpark} material={{ color: "#ffdd60" }} />
      <ParticleEmitter
        count={6}
        spawn={spawnSmoke}
        update={updateSmoke}
        geometry={smokeGeo}
        material={{ color: "#5a5650", opacity: 0.15, blending: THREE.NormalBlending }}
      />
      <pointLight ref={lightRef} position={[0, 0.4, 0]} color="#ff8a3a" intensity={2} distance={5} decay={2} />
      <mesh position={[0, 0.02, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.7, 16]} />
        <meshBasicMaterial color="#ff6a2a" transparent opacity={0.2} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}