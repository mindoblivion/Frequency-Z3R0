// Lightweight environmental VFX layer — pooled, distance-aware, mobile-friendly.
// Reuses the existing ParticleEmitter (one InstancedMesh draw call per effect,
// CPU-simulated, recycled). Particles spawn in world space within a radius of
// the player and recycle when they leave it, so effects only ever exist near
// the player's nearby view. A shared gust timer occasionally strengthens the
// wind and stirs extra debris. Per-zone palettes match the weathered palette.
//
// Visual-only. No gameplay, collision, navigation, quest, flag, combat, save,
// UI, or object-position changes. Hidden during combat (matches the existing
// dressing-gating in ZoneScene for clean combat sightlines).
import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGame } from "@/game/store";
import { playerPosition } from "@/game/playerRef";
import ParticleEmitter from "./ParticleEmitter";

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const DEBRIS_GEO = new THREE.PlaneGeometry(0.06, 0.06);

function makeGust() {
  return { t: 0, strength: 0, next: 5 + Math.random() * 6 };
}

// ── Dust: suspended windblown particles around the player ────────────
function makeDust(cfg, gust) {
  const { R, yMin, yMax, color, count, wind } = cfg;
  return {
    count,
    spawn() {
      const px = playerPosition.current.x, pz = playerPosition.current.z;
      const a = Math.random() * TAU;
      const r = Math.sqrt(Math.random()) * R;
      const base = rand(0.6, 1.4);
      return {
        pos: [px + Math.cos(a) * r, rand(yMin, yMax), pz + Math.sin(a) * r],
        vel: [rand(-0.15, 0.15), rand(-0.04, 0.06), rand(-0.15, 0.15)],
        scale: base,
        base,
        opacity: rand(0.5, 1),
        life: rand(5, 9),
        rot: 0,
      };
    },
    update(p, dt, t) {
      const w = wind + gust.strength * 0.7;
      p.pos[0] += (p.vel[0] + w) * dt;
      p.pos[1] += (p.vel[1] + Math.sin(t * 0.5 + p.pos[0] * 0.3) * 0.02) * dt;
      p.pos[2] += (p.vel[2] + w * 0.3) * dt;
      p.life -= dt;
      const lr = p.life / (p.maxLife || 1);
      p.scale = p.base * Math.min(1, Math.max(0, lr * 3));
      const dx = p.pos[0] - playerPosition.current.x;
      const dz = p.pos[2] - playerPosition.current.z;
      if (dx * dx + dz * dz > R * R) p.life = 0;
    },
    material: { color, opacity: 0.13, blending: THREE.NormalBlending, depthWrite: false },
  };
}

// ── Debris: occasional tumbling bits, stirred harder by gusts ────────
function makeDebris(cfg, gust) {
  const { R, color, count, wind } = cfg;
  return {
    count,
    spawn() {
      const px = playerPosition.current.x, pz = playerPosition.current.z;
      const a = Math.random() * TAU;
      const r = Math.sqrt(Math.random()) * R;
      const base = rand(0.5, 1.2);
      return {
        pos: [px + Math.cos(a) * r, rand(0.2, 3), pz + Math.sin(a) * r],
        vel: [rand(-0.1, 0.1), rand(-0.05, 0.05), rand(-0.1, 0.1)],
        scale: base,
        base,
        opacity: rand(0.4, 0.7),
        life: rand(4, 7),
        rot: Math.random() * TAU,
        spin: rand(-2, 2),
      };
    },
    update(p, dt) {
      const w = wind * 1.4 + gust.strength * 1.6;
      p.pos[0] += (p.vel[0] + w) * dt;
      p.pos[1] += p.vel[1] * dt;
      p.pos[2] += (p.vel[2] + w * 0.4) * dt;
      p.vel[1] -= 0.08 * dt;
      if (p.pos[1] < 0.15) { p.pos[1] = 0.15; p.vel[1] = 0.05; }
      p.rot += p.spin * dt;
      p.life -= dt;
      const lr = p.life / (p.maxLife || 1);
      p.scale = p.base * Math.min(1, Math.max(0, lr * 3));
      const dx = p.pos[0] - playerPosition.current.x;
      const dz = p.pos[2] - playerPosition.current.z;
      if (dx * dx + dz * dz > R * R) p.life = 0;
    },
    material: { color, opacity: 0.5, blending: THREE.NormalBlending, depthWrite: false },
    geometry: DEBRIS_GEO,
  };
}

// ── Radioactive motes: contamination haze, denser toward ravine center ─
function makeRadMotes(cfg, gust) {
  const { R, color, count, wind } = cfg;
  return {
    count,
    spawn() {
      const px = playerPosition.current.x, pz = playerPosition.current.z;
      const a = Math.random() * TAU;
      const r = Math.sqrt(Math.random()) * R;
      const base = rand(0.5, 1.3);
      return {
        pos: [px + Math.cos(a) * r, rand(0.2, 4), pz + Math.sin(a) * r],
        vel: [rand(-0.1, 0.1), rand(0.02, 0.12), rand(-0.1, 0.1)],
        scale: base,
        base,
        opacity: rand(0.4, 0.8),
        life: rand(5, 8),
        rot: 0,
      };
    },
    update(p, dt, t) {
      const w = wind + gust.strength * 0.4;
      p.pos[0] += (p.vel[0] + w) * dt;
      p.pos[1] += (p.vel[1] + Math.sin(t * 0.4 + p.pos[2]) * 0.015) * dt;
      p.pos[2] += (p.vel[2] + w * 0.3) * dt;
      p.life -= dt;
      // brighter + larger near the ravine center (world x ≈ 0)
      const axis = Math.max(0, 1 - Math.abs(p.pos[0]) / 22);
      p.opacity = 0.25 + 0.75 * axis;
      const lr = p.life / (p.maxLife || 1);
      p.scale = p.base * (0.4 + 0.6 * axis) * Math.min(1, Math.max(0, lr * 3));
      const dx = p.pos[0] - playerPosition.current.x;
      const dz = p.pos[2] - playerPosition.current.z;
      if (dx * dx + dz * dz > R * R) p.life = 0;
    },
    material: { color, opacity: 0.14, blending: THREE.NormalBlending, depthWrite: false },
  };
}

// ── Campfire ash: restrained rising embers near the Dry Gulch fire ───
const CAMPFIRE = { x: 0, z: 2 };
function makeAsh(gust) {
  const R = 26;
  return {
    count: 8,
    spawn() {
      const px = playerPosition.current.x, pz = playerPosition.current.z;
      const dx = px - CAMPFIRE.x, dz = pz - CAMPFIRE.z;
      if (dx * dx + dz * dz > R * R) {
        return { pos: [0, 0, 0], vel: [0, 0, 0], scale: 0.001, base: 0.001, opacity: 0, life: 0.01, rot: 0 };
      }
      const a = Math.random() * TAU;
      const r = Math.random() * 0.6;
      const base = rand(0.5, 1.1);
      return {
        pos: [CAMPFIRE.x + Math.cos(a) * r, 0.3 + Math.random() * 0.3, CAMPFIRE.z + Math.sin(a) * r],
        vel: [rand(-0.05, 0.05), rand(0.15, 0.3), rand(-0.05, 0.05)],
        scale: base,
        base,
        opacity: rand(0.4, 0.7),
        life: rand(2.5, 4),
        rot: 0,
      };
    },
    update(p, dt, t) {
      p.pos[0] += p.vel[0] * dt;
      p.pos[1] += p.vel[1] * dt;
      p.pos[2] += p.vel[2] * dt;
      p.vel[1] *= 0.98;
      p.vel[0] += Math.sin(t * 0.5 + p.pos[1]) * 0.004;
      p.life -= dt;
      p.scale = p.base * Math.min(1, Math.max(0, (p.life / (p.maxLife || 1)) * 2.5));
    },
    material: { color: "#8a6e54", opacity: 0.2, blending: THREE.NormalBlending, depthWrite: false },
  };
}

const ZONE_CFG = {
  reservoir: { dust: { R: 24, yMin: 0.3, yMax: 4.5, color: "#b89868", count: 22, wind: 0.25 } },
  overworld: {
    dust: { R: 26, yMin: 0.3, yMax: 5, color: "#c0a070", count: 24, wind: 0.35 },
    debris: { R: 24, color: "#6a5848", count: 5, wind: 0.3 },
  },
  dryGulch: {
    dust: { R: 22, yMin: 0.3, yMax: 4, color: "#d0b078", count: 26, wind: 0.22 },
    debris: { R: 22, color: "#6a5848", count: 6, wind: 0.25 },
    ash: true,
  },
  quietStretch: { motes: { R: 20, color: "#6f8a66", count: 26, wind: 0.18 } },
};

export default function EnvVfx() {
  const { zone, combat } = useGame();
  const gust = useRef(makeGust());

  useFrame((_, delta) => {
    const g = gust.current;
    const dt = Math.min(delta, 0.05);
    g.t += dt;
    if (g.t > g.next) {
      g.strength = 1;
      g.next = g.t + 6 + Math.random() * 8;
    }
    g.strength *= Math.exp(-dt * 0.7);
  });

  const emitters = useMemo(() => {
    const c = ZONE_CFG[zone];
    if (!c) return [];
    const list = [];
    if (c.dust) list.push({ key: "dust", ...makeDust(c.dust, gust.current) });
    if (c.debris) list.push({ key: "debris", ...makeDebris(c.debris, gust.current) });
    if (c.motes) list.push({ key: "motes", ...makeRadMotes(c.motes, gust.current) });
    if (c.ash) list.push({ key: "ash", ...makeAsh(gust.current) });
    return list;
  }, [zone]);

  if (combat || !ZONE_CFG[zone]) return null;

  return (
    <group key={zone}>
      {emitters.map((e) => (
        <ParticleEmitter key={e.key} count={e.count} spawn={e.spawn} update={e.update} material={e.material} geometry={e.geometry} />
      ))}
    </group>
  );
}